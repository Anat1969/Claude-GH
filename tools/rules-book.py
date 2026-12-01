#!/usr/bin/env python3
"""ספר הכללים: כל ההנחיות הפעילות של Claude-GH, מסודרות לפי נושאים (ענת, 01.12.2026).

"תיצור לי קובץ להורדה, בו כתוב כל ה-MD של קלוד, מובנה, מסודר, לפי נושאים,
כדי שאבדוק איזה דברים צריך עוד להוסיף שחסרים לי בקובץ."

המקורות: CLAUDE.md (בלי היומן), context/CORE.md, context/UPGRADE.md ו-rules/*.md (בלי "הוחלף").
כל כלל מועתק מילה במילה, עם המקור שלו. הסקילים מופיעים בנספח כמפת כותרות.
הספר נגזר, ולא עורכים אותו: מריצים שוב אחרי כל שינוי בהנחיות.

  python3 tools/rules-book.py            -> docs/rules-book.md, docs/rules-book.docx
"""
import re, subprocess, pathlib, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent

TOPICS = [
    ('core',     'עקרונות־על וחשיבה', 'רמה 999, אסתרטגיה, תורת התקשורת החזותית: מה קודם לכל כלל אחר.'),
    ('lang',     'שפה ותקשורת עם ענת', 'עברית, מבנה תשובה, דיאלוג בלחיצה, ואיך מדברים על מה שנעשה.'),
    ('process',  'תהליך עבודה ואפיון', 'ניסוח מחדש, אפיון, אפליקציה קיימת, ניסיון באפליקציה אחת.'),
    ('deliver',  'מיזוג, פריסה ומסירה', 'מתי ממזגים ופורסים, בדיקת סגירה, קישור חי.'),
    ('structure','מבנה האפליקציה והדפים', 'בעלות ולוגו, סרגל, כריכה, מערכת דפים קבועה.'),
    ('design',   'שפת עיצוב', 'צבע, טיפוגרפיה, כפתורים, קומפוזיציה, תמונות ואייקונים.'),
    ('ux',       'חוויית משתמש וזרימה', 'ניווט, דפדוף, סינון, מיון, מפות, הסברים בתוך המסך.'),
    ('content',  'תוכן, כתבות ותוצרים', 'ידע, הבנה, יישום, כתבה, מאמר, מסה, יצירה, A4.'),
    ('data',     'נתונים, תשתית ובינה', 'Supabase, בלי התחברות, חיבורים, Gemini.'),
    ('video',    'סרטון, קול ומוזיקה', 'סרטון הדגמה, קריינות, מוזיקה ושיתוף.'),
    ('quality',  'בדיקה ואיכות', 'כלי אמיתי, בדיקות אוטומטיות, שערים לפני מסירה.'),
    ('quota',    'מכסות, תזמון ולילה', 'מכסת Vercel, חלון תחזוקה, תור השבחה.'),
    ('learn',    'למידה, זיכרון וחיסכון', 'איך כלל נכנס, זיכרון בין שיחות, חיסכון בטוקנים.'),
]
NAME = {k: n for k, n, _ in TOPICS}

# סדר הבדיקה חשוב: הנושא הספציפי לפני הכללי.
KEYWORDS = [
    ('video',    r'סרטון|קריינות|מוזיקה|מנגינה|\bTTS\b|הילה|Aoede'),
    ('deliver',  r'ממזג|מיזוג|פורס|פריסה|Vercel|קישור ישיר|כתובת חיה|ענף|\bPR\b|מסירה'),
    ('quota',    r'מכסה|לילי|לילה|תזמון|חלון תחזוקה'),
    ('content',  r'כתבה|כתבות|מאמר|מסה|יצירה|יצירות|הייקו|ציטוט|A4|פוסט|תוצר'),
    ('data',     r'Supabase|סופהבייס|Edge|Gemini|\bAI\b|בינה|התחברות|סיסמה|בענן|נתונים|חיבור'),
    ('structure',r'לוגו|סרגל|כריכה|בעלות|ai-menu|app-cover|דף הבית|מערכת דפים'),
    ('design',   r'צבע|גופן|טיפוגרפ|כפתור|קומפוזיציה|תמונה|תמונות|אייקון|רקע|צל|גריד|מרקר|השחרה|עיצוב'),
    ('ux',       r'לחיצ|דפדוף|סינון|מיון|ניווט|מפה|זום|גלילה|נייד|רשימה'),
    ('quality',  r'בדיקה|נבדק|Playwright|שער'),
    ('lang',     r'עברית|שפה|ניסוח|תשובה'),
]

def classify(text, default):
    for key, pat in KEYWORDS:
        if re.search(pat, text):
            return key
    return default

# מקור -> (ברירת מחדל, האם לסווג כל כלל לפי מילים)
CLAUDE_SECTIONS = {
    '0': ('core', True), '1': ('lang', True), '2': ('process', False), '3': ('structure', False),
    '4': ('structure', False), '5': ('design', False), '6': ('data', False), '7': ('quality', False),
    '8': ('quality', True), '9': ('quota', False), '9א': ('process', False), '9ב': ('ux', True),
    '9ג': ('data', False), '10': ('learn', False), '10א': ('learn', False), '10ב': ('learn', True),
    '11': ('learn', False),
}
RULE_FILES = {
    'language.md': ('lang', True), 'narrative.md': ('content', True), 'schemas.md': ('process', False),
    'ux.md': ('ux', True), 'design.md': ('design', True), 'README.md': ('learn', False),
}
SKIP_HEAD = re.compile(r'^#{1,4}\s*(יומן תיקונים|הוחלף|למדנו בבנייה)')
CORE_OVERRIDE = re.compile(r'תורת התקשורת|רמה 999|אסתרטגיה|ניסוח מחדש|מעבר לבקשה|DNA|השראה|מזקק כוונה|אבולוציה|זיקוק')


def blocks(text):
    """מחזיר (כותרת סעיף, גוש) לכל כלל ברמה העליונה, עם תתי הכללים שלו."""
    out, head, cur, skip = [], '', [], False
    def flush():
        if cur and not skip:
            out.append((head, '\n'.join(cur).rstrip()))
    for line in text.split('\n'):
        h = re.match(r'^(#{2,4})\s+(.*)', line)
        if h:
            flush(); cur = []
            if len(h.group(1)) == 2:
                skip = bool(SKIP_HEAD.match(line))
            head = h.group(2) if len(h.group(1)) == 2 else head
            continue
        if re.match(r'^(- |\d+\. )', line):
            flush(); cur = [line]
        elif cur and (line.startswith('  ') or line.startswith('\t')):
            cur.append(line)
        elif cur and line.strip() == '':
            flush(); cur = []
    flush()
    return out


def section_id(head):
    m = re.match(r'^(\d+[א-ת]?)\.', head)
    return m.group(1) if m else None


def collect():
    book = {k: [] for k, _, _ in TOPICS}
    claude = (ROOT / 'CLAUDE.md').read_text(encoding='utf8')
    for head, b in blocks(claude):
        sid = section_id(head)
        if sid not in CLAUDE_SECTIONS:
            continue
        default, auto = CLAUDE_SECTIONS[sid]
        key = classify(b, default) if auto else default
        if sid == '0' and CORE_OVERRIDE.search(b.split('\n')[0]):
            key = 'core'
        book[key].append((b, f'CLAUDE.md, סעיף {sid}'))
    for f in sorted((ROOT / 'rules').glob('*.md')):
        default, auto = RULE_FILES.get(f.name, ('learn', False))
        for head, b in blocks(f.read_text(encoding='utf8')):
            key = default
            if auto:
                key = 'video' if 'סרטון' in head else classify(b, default)
            book[key].append((b, f'rules/{f.name}' + (f', {head}' if head else '')))
    core = (ROOT / 'context/CORE.md').read_text(encoding='utf8')
    always = core.split('## תמיד')[1].split('\n## ')[0]
    for _, b in blocks('## תמיד\n' + always):
        key = 'core' if CORE_OVERRIDE.search(b) else classify(b, 'core')
        book[key].append((b, 'context/CORE.md, תמיד'))
    gate = core.split('## שער')[1].split('\n## ')[0].split('\n', 1)[1]
    return book, gate


def skills_index():
    lines = []
    for p in sorted((ROOT / '.claude/skills').glob('*/SKILL.md')) + [ROOT / '.claude/skills/anat-design-language/DOCTRINE.md']:
        heads = [l for l in p.read_text(encoding='utf8').split('\n') if re.match(r'^#{2,3}\s', l)]
        rel = p.relative_to(ROOT)
        lines.append(f'### {rel.parent.name} ({rel.name}, {sum(1 for _ in p.open(encoding="utf8"))} שורות)\n')
        for h in heads:
            depth = h.index(' ')
            lines.append(('  ' if depth == 3 else '') + '- ' + h[depth + 1:].strip())
        lines.append('')
    return '\n'.join(lines)


def main():
    book, gate = collect()
    today = datetime.date.today().strftime('%d.%m.%Y')
    total = sum(len(v) for v in book.values())
    md = [
        '---', 'title: "ספר הכללים של ענת"', f'subtitle: "כל ההנחיות הפעילות ב-Claude-GH, לפי נושאים. נכון ל-{today}"',
        'lang: he', 'dir: rtl', '---', '',
        '# איך משתמשים בספר',
        '',
        f'בספר **{total}** כללים פעילים, מחולקים ל-**{len(TOPICS)}** נושאים.',
        '',
        'כל כלל מועתק מילה במילה מהמקור שלו, והמקור כתוב מתחתיו בקטן.',
        '',
        'כלל שמופיע פעמיים (למשל גם ב-CLAUDE.md וגם ב-`rules/`) מופיע כאן פעמיים, כדי שיהיה קל לראות איפה כתוב מה.',
        '',
        '**לבדיקה:** בסוף כל נושא יש שורה "מה חסר כאן?". ==כותבים שם מה חסר, ושולחים את הקובץ בשיחה.==',
        '',
        'לא נכללו: יומן התיקונים, סעיפי "הוחלף" וסעיף "למדנו בבנייה". את הסקילים המפורטים מסכם נספח בסוף הספר, כמפת כותרות.',
        '',
        '# השער: עשרת הכללים שנשברו הכי הרבה',
        '',
        gate.strip(),
        '',
    ]
    for i, (key, name, desc) in enumerate(TOPICS, 1):
        md += [f'# {i}. {name}', '', f'*{desc}* **{len(book[key])}** כללים.', '']
        for b, src in book[key]:
            md += [b, '', '::: {custom-style="Source"}', f'מקור: {src}', ':::', '']
        md += ['**מה חסר כאן?**', '', '&nbsp;', '', '&nbsp;', '']
    upgrade = (ROOT / 'context/UPGRADE.md').read_text(encoding='utf8')
    upgrade = re.sub(r'^# .*\n', '', upgrade, count=1)
    md += ['# נספח א. סבב השדרוג בתחילת כל שיחה על אפליקציה', '', upgrade.strip(), '',
           '# נספח ב. מה מפורט בסקילים', '', 'רשימת הכותרות של כל סקיל בריפו. הפירוט המלא נמצא בקבצים עצמם.', '',
           skills_index()]
    text = '\n'.join(md)
    text = re.sub(r'==(.+?)==', r'**\1**', text)
    out = ROOT / 'docs/rules-book.md'
    out.write_text(text, encoding='utf8')
    ref = ROOT / 'tools/rules-book-reference.docx'
    cmd = ['pandoc', str(out), '-o', str(ROOT / 'docs/rules-book.docx'), '--toc', '--toc-depth=1',
           '-M', 'toc-title=תוכן העניינים']
    if ref.exists():
        cmd += ['--reference-doc', str(ref)]
    subprocess.run(cmd, check=True)
    print(f'{total} כללים ב-{len(TOPICS)} נושאים -> docs/rules-book.md, docs/rules-book.docx')
    for k, n, _ in TOPICS:
        print(f'  {n}: {len(book[k])}')


if __name__ == '__main__':
    main()
