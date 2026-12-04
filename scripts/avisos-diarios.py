import json
import os
import uuid
from datetime import datetime, date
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

def payload(day, tag, title, message, destination):
    return dict(app_id=APP, target_channel='push', isAnyWeb=True,
                headings={'en': title}, contents={'en': message},
                url=SITE + destination, ttl=21600,
                idempotency_key=str(uuid.uuid5(uuid.UUID(APP), f'{tag}:{day}')),
                filters=[dict(field='tag', key=tag, relation='=', value='yes')])

def main():
    now = datetime.now(ZoneInfo('America/Cuiaba'))
    day = now.date()
    dry = os.environ.get('DRY_RUN', 'true') != 'false'
    api_key = onesignal_key()
    if not dry and not 6 <= now.hour < 9:
        print('Fora da janela de envio (6h às 9h de Cuiabá); nenhum aviso enviado.')
        return
    jobs = []
    failures = []
    try:
        if devotional(day):
            jobs.append(('md_daily_live', 'A meditação de hoje está pronta!', 'Toque para ler ou ouvir a reflexão de hoje.', ''))
        else:
            print('Sem meditação publicada para hoje.')
    except Exception:
        failures.append('Falha ao verificar a meditação de hoje.')
    if date(2027, 1, 1) <= day <= date(2027, 12, 31):
        jobs.append(('md_bible_2027_live', 'Vamos à leitura bíblica de hoje?', 'Toque para ver as passagens do dia.', 'leitura-2027/'))
    for job in jobs:
        data = payload(day, *job)
        if dry:
            print('Simulação:', job[0], data['url'])
            continue
        try:
            result = request('https://api.onesignal.com/notifications',
                             {'Authorization': 'Key ' + api_key, 'Content-Type': 'application/json'}, data)
            if result.get('id'):
                print('Aceito pelo OneSignal:', job[0])
            elif result.get('id') == '' and not result.get('errors'):
                print('Sem destinatários:', job[0])
            else:
                failures.append('OneSignal não confirmou o envio: ' + job[0])
        except Exception:
            failures.append('Falha ao enviar: ' + job[0])
    if failures:
        raise RuntimeError(' '.join(failures))

if __name__ == '__main__':
    main()
