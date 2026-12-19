"""Jembatan Telegram ke SIKA: pesan masuk diteruskan ke Back-End, balasannya dikirim kembali."""
import hashlib
import os
import re
import time

import requests

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

TOKEN = os.getenv('TELEGRAM_BOT_TOKEN', '')
BACKEND_URL = os.getenv('BACKEND_URL', 'http://127.0.0.1:5000/api/v1/chat')
TG = f'https://api.telegram.org/bot{TOKEN}'
URL_RE = re.compile(r'\s*https?://\S+')

# satu chat Telegram = satu sesi (disimpan di memori; hilang jika bot dimatikan)
sessions = {}

WELCOME = ('Halo! Aku SIKA, asisten virtual LPK Star Skills Innovations. '
           'Tanyakan seputar program pelatihan, persyaratan, atau pendaftaran ya.')


def visitor_key(chat_id):
    """Id chat di-hash supaya tidak menyimpan id Telegram mentah di database."""
    return 'tg_' + hashlib.sha256(f'sika-{chat_id}'.encode()).hexdigest()[:16]


def ask_backend(chat_id, text):
    payload = {'visitor_key': visitor_key(chat_id), 'message': text}
    if chat_id in sessions:
        payload['session_id'] = sessions[chat_id]
    r = requests.post(BACKEND_URL, json=payload, timeout=40)
    body = r.json()
    data = body.get('data') if isinstance(body.get('data'), dict) else body
    if data.get('session_id'):
        sessions[chat_id] = data['session_id']
    return data.get('reply') or 'Maaf, SIKA belum bisa menjawab sekarang.', data.get('whatsapp_url')


def send(chat_id, text, wa_url=None):
    payload = {'chat_id': chat_id, 'text': text[:4000]}
    if wa_url:
        payload['reply_markup'] = {'inline_keyboard': [[
            {'text': 'Tanya Admin via WhatsApp', 'url': wa_url}]]}
    requests.post(f'{TG}/sendMessage', json=payload, timeout=15)


def handle(update):
    msg = update.get('message') or {}
    text = (msg.get('text') or '').strip()
    chat_id = (msg.get('chat') or {}).get('id')
    if not chat_id or not text:
        return
    if text.startswith('/start'):
        send(chat_id, WELCOME)
        return
    requests.post(f'{TG}/sendChatAction', json={'chat_id': chat_id, 'action': 'typing'}, timeout=10)
    try:
        reply, wa_url = ask_backend(chat_id, text)
    except Exception as exc:
        print('Gagal menghubungi Back-End:', exc)
        send(chat_id, 'Maaf, layanan SIKA sedang tidak dapat dihubungi. Coba lagi sebentar ya.')
        return
    # tombol sudah menampung tautan WhatsApp, jadi tautan mentah dihapus dari teks
    send(chat_id, URL_RE.sub('', reply).strip(), wa_url)


def main():
    if not TOKEN:
        raise SystemExit('TELEGRAM_BOT_TOKEN belum diisi di telegram_bot\\.env')
    print('Bot berjalan. Tekan Ctrl+C untuk berhenti.')
    offset = None
    while True:
        try:
            r = requests.get(f'{TG}/getUpdates',
                             params={'timeout': 30, 'offset': offset}, timeout=40)
            for upd in r.json().get('result', []):
                offset = upd['update_id'] + 1
                handle(upd)
        except KeyboardInterrupt:
            break
        except Exception as exc:
            print('Error:', exc)
            time.sleep(3)


if __name__ == '__main__':
    main()