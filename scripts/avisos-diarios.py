import json
import os
import uuid
from datetime import datetime, date, time, timedelta, timezone
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from zoneinfo import ZoneInfo

APP = '845cc9ab-d6b9-456d-821a-814458630c68'
SITE = 'https://arleyfranco.github.io/meditacao-diaria/'
DATA = 'https://ftyvjlnrmvtptdbmwvug.supabase.co/rest/v1/meditacoes'
PUBLIC_KEY = 'sb_publishable_6HysHTrRzTyXhZyE0Pph_g_kUuj-Bnk'

def onesignal_key():
    key = os.environ.get('ONESIGNAL_API_KEY', '').strip()
    if not key:
        raise RuntimeError('Cadastre o segredo ONESIGNAL_API_KEY no GitHub.')
    if not key.isascii() or not key.isprintable() or any(c.isspace() for c in key):
        raise RuntimeError('O segredo ONESIGNAL_API_KEY deve conter somente a chave, em uma linha.')
    return key


def request(url, headers, payload=None):
    body = None if payload is None else json.dumps(payload).encode()
    try:
        with urlopen(Request(url, data=body, headers=headers), timeout=20) as response:
            return json.load(response)
    except HTTPError as exc:
        raise RuntimeError(f'{url.split("/")[2]} retornou HTTP {exc.code}') from None

def devotional(day):
    query = urlencode(dict(select='data,titulo,meditacao', data='eq.' + day.isoformat()))
    rows = request(DATA + '?' + query, {'apikey': PUBLIC_KEY})
    return any(row['data'] == day.isoformat() and (row['titulo'] or '').strip()
               and (row['meditacao'] or '').strip() for row in rows)

def payload(day, tag, title, message, destination, send_after=None):
    data = dict(app_id=APP, target_channel='push', isAnyWeb=True,
                headings={'en': title}, contents={'en': message},
                url=SITE + destination, ttl=21600,
                idempotency_key=str(uuid.uuid5(uuid.UUID(APP), f'{tag}:{day}')),
                filters=[dict(field='tag', key=tag, relation='=', value='yes')])
    if send_after is not None:
        data['send_after'] = send_after.astimezone(timezone.utc).isoformat()
    return data

def planned_dates(now, tomorrow_only=False):
    today = now.date()
    tomorrow = today + timedelta(days=1)
    at_six = lambda day: datetime.combine(day, time(6), tzinfo=now.tzinfo)
    if not tomorrow_only and now.hour < 9:
        yield today, at_six(today) if now.hour < 6 else None
    yield tomorrow, at_six(tomorrow)


def main():
    now = datetime.now(ZoneInfo('America/Cuiaba'))
    dry = os.environ.get('DRY_RUN', 'true') != 'false'
    tomorrow_only = os.environ.get('AVISOS_ADIANTAR_APENAS') == 'true'
    api_key = onesignal_key()
    failures = []
    for day, send_after in planned_dates(now, tomorrow_only):
        jobs = []
        try:
            if devotional(day):
                jobs.append(('md_daily_live', 'A meditação de hoje está pronta!', 'Toque para ler ou ouvir a reflexão de hoje.', ''))
            else:
                print(f'{day}: sem meditação publicada; aviso não programado.')
        except Exception:
            failures.append(f'{day}: falha ao verificar a meditação.')
        if date(2027, 1, 1) <= day <= date(2027, 12, 31):
            jobs.append(('md_bible_2027_live', 'Vamos à leitura bíblica de hoje?', 'Toque para ver as passagens do dia.', 'leitura-2027/'))
        for tag, title, message, destination in jobs:
            data = payload(day, tag, title, message, destination, send_after)
            intended = data.get('send_after', 'imediato')
            if dry:
                print(f'Simulação {day}: {tag} · {intended} · {data["url"]}')
                continue
            try:
                result = request('https://api.onesignal.com/notifications',
                                 {'Authorization': 'Key ' + api_key, 'Content-Type': 'application/json'}, data)
                if result.get('id'):
                    print(f'Aceito pelo OneSignal: {day} · {tag} · {intended}')
                elif result.get('id') == '' and not result.get('errors'):
                    print(f'Sem destinatários: {day} · {tag}')
                else:
                    failures.append(f'{day}: OneSignal não confirmou {tag}.')
            except Exception as exc:
                safe_reason = str(exc) if isinstance(exc, RuntimeError) and str(exc).startswith('api.onesignal.com retornou HTTP ') else ''
                failures.append(f'{day}: falha ao enviar {tag}. {safe_reason}'.strip())
    if failures:
        raise RuntimeError(' '.join(failures))


if __name__ == '__main__':
    main()
