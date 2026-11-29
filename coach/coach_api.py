#!/usr/bin/env python3
"""Talk to the Daily Checklist Apps Script endpoint with the COACH key.

Needs two environment variables (set in the cloud environment, never in the repo):
  COACH_URL  the web app URL (https://script.google.com/macros/s/.../exec)
  COACH_KEY  the COACH KEY printed by setup() — read-only on data, can post coach messages

Usage:
  coach_api.py get [--days N] [--out FILE]       data + coach messages + profile as JSON
  coach_api.py post --date YYYY-MM-DD --kind daily|weekly|note --title T --body-file F
  coach_api.py profile --file F                  replace coach-profile.md

The key is never printed. Exit code 1 on any error.
"""
import argparse, json, os, sys, urllib.request, urllib.error

ALLOWED_PREFIX = 'https://script.google.com/'  # only ever send the key to Google Apps Script


def call(payload):
    url, key = os.environ.get('COACH_URL', '').strip(), os.environ.get('COACH_KEY', '').strip()
    if not url.startswith(ALLOWED_PREFIX) or not key:
        sys.exit('COACH_URL / COACH_KEY are not set correctly in the environment')
    payload['coachSecret'] = key
    req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'),
                                 headers={'Content-Type': 'text/plain;charset=utf-8'}, method='POST')
    # Apps Script answers POST with a 302 to script.googleusercontent.com; urllib follows it as GET (correct).
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            text = r.read().decode('utf-8')
    except urllib.error.URLError as e:
        sys.exit(f'request failed: {e}')
    try:
        data = json.loads(text)
    except ValueError:
        sys.exit('endpoint did not return JSON (check COACH_URL / deployment): ' + text[:200])
    if not data.get('ok'):
        sys.exit('endpoint error: ' + str(data.get('error')))
    return data


def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest='cmd', required=True)
    g = sub.add_parser('get'); g.add_argument('--days', type=int, default=0); g.add_argument('--out')
    m = sub.add_parser('post')
    m.add_argument('--date', required=True); m.add_argument('--kind', required=True, choices=['daily', 'weekly', 'note'])
    m.add_argument('--title', required=True); m.add_argument('--body-file', required=True)
    f = sub.add_parser('profile'); f.add_argument('--file', required=True)
    a = p.parse_args()

    if a.cmd == 'get':
        data = call({'action': 'coach_get', 'days': a.days})
        data.pop('ok', None)
        text = json.dumps(data, ensure_ascii=False, indent=1)
        if a.out:
            with open(a.out, 'w', encoding='utf-8') as fh: fh.write(text)
            print(f'saved to {a.out}')
        else:
            print(text)
    elif a.cmd == 'post':
        with open(a.body_file, encoding='utf-8') as fh: body = fh.read().strip()
        r = call({'action': 'coach_post', 'message': {'date': a.date, 'kind': a.kind, 'title': a.title, 'body': body}})
        print(f'posted ({r.get("count")} messages stored)')
    elif a.cmd == 'profile':
        with open(a.file, encoding='utf-8') as fh: text = fh.read()
        call({'action': 'profile_set', 'profile': text})
        print('profile saved')


if __name__ == '__main__':
    main()
