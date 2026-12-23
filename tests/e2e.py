import subprocess, json, re, os, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:5055'; DB = 'postgresql://postgres@127.0.0.1:5499/csp'
SHOTS = os.environ.get('SHOTS', '/tmp/csp-shots'); os.makedirs(SHOTS, exist_ok=True)
def sql(q): return subprocess.run(['psql', DB, '-qAtc', q], capture_output=True, text=True, check=True).stdout.strip()
import time
def db_is(q, v):
    for _ in range(40):
        if sql(q) == v: return True
        time.sleep(.2)
    return False
results = []
def check(name, ok): results.append(ok); print(('PASS ' if ok else 'FAIL ') + name)
def api(path, token=None, method='GET', body=None):
    r = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
        headers={'Content-Type': 'application/json', 'Prefer': 'return=representation', **({'Authorization': 'Bearer ' + token} if token else {})})
    try:
        with urllib.request.urlopen(r) as x: return x.status, json.loads(x.read() or 'null')
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or 'null')

with sync_playwright() as p:
    br = p.chromium.launch()
    errors = []
    def newpage(w=1280, h=850):
        pg = br.new_context(viewport={'width': w, 'height': h}, accept_downloads=True).new_page()
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.set_default_timeout(8000)
        pg.route(re.compile('fonts\\.g'), lambda r: r.abort())
        return pg
    def nav(pg, h): pg.goto(f'{BASE}/#/{h}'); pg.wait_for_load_state('networkidle')
    def seen(pg, text):
        try: pg.get_by_text(text).first.wait_for(); return True
        except Exception: return False
    def signup(pg, name, email):
        nav(pg, 'login'); pg.get_by_role('button', name='Create an account').click()
        pg.get_by_label('Full name').fill(name); pg.get_by_label('Email').fill(email)
        pg.get_by_label('Password', exact=True).fill('password123'); pg.get_by_label('Repeat password').fill('password123')
        pg.get_by_role('button', name='Create student account').click(); pg.wait_for_url('**/#/dashboard'); pg.wait_for_load_state('networkidle')
    token = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('csp.session')).access_token")

    s = newpage()
    nav(s, ''); check('home shows hero, announcements and resources', seen(s, 'Welcome to Your CS World!') and seen(s, 'Welcome to CS Portal') and seen(s, 'Sample seminar outline'))
    s.screenshot(path=f'{SHOTS}/home.png')
    for h in ['subjects/3','academy','library','quizzes','projects','news','career','support','about','planner','dashboard','admin','nope']:
        nav(s, h); s.locator('h1').first.wait_for(); check(f'page #/{h} renders', True)
    signup(s, 'Test Student', 'student@example.com')
    check('sign up creates a student profile', sql("select role from profiles where email='student@example.com'") == 'student')
    st = token(s)

    # security
    check('student cannot read quiz answers', api('/rest/v1/questions?select=*', st)[1] == [])
    check('student cannot promote self', api('/rest/v1/profiles?full_name=eq.Test%20Student', st, 'PATCH', {'role': 'admin'})[0] == 400)
    check('student cannot publish announcements', api('/rest/v1/announcements', st, 'POST', {'title': 'hacked'})[0] == 400)
    check('student cannot add resources', api('/rest/v1/resources', st, 'POST', {'title': 'hacked', 'type': 'link'})[0] == 400)
    check('student cannot self-approve a project', api('/rest/v1/projects', st, 'POST', {'title': 'Sneaky', 'description': 'x' * 30, 'category': 'Web', 'status': 'approved'})[0] == 400)
    check('student cannot call admin stats', api('/rest/v1/rpc/admin_stats', st, 'POST', {})[0] == 400)
    check('anonymous cannot read profiles or feedback', api('/rest/v1/profiles')[1] == [] and api('/rest/v1/feedback')[1] == [])
    check('javascript: links are rejected', sql("select count(*) from resources where url like 'javascript%'") == '0')

    # quiz: answer all correctly except one
    nav(s, 'quiz/20000000-0000-0000-0000-000000000001'); s.get_by_role('button', name='Start quiz').click(); s.locator('fieldset').first.wait_for()
    sets = s.locator('fieldset')
    for i in range(sets.count()):
        prompt = sets.nth(i).locator('legend').inner_text().split('. ', 1)[1]
        c = int(sql("select correct_index from questions where prompt='%s'" % prompt.replace("'", "''")))
        sets.nth(i).locator('input').nth(c if i else (c + 1) % sets.nth(i).locator('input').count()).check()
    s.get_by_role('button', name='Submit answers').click()
    check('quiz grades 4/5 and shows explanations', seen(s, 'Your score: 4/5') and s.locator('ol li.card').count() == 5)
    nav(s, 'quizzes'); check('previous results listed', seen(s, '4/5'))

    # library: search, filter, favorite, download
    nav(s, 'library'); s.get_by_label('Search the library').fill('sqlbolt'); check('library search', seen(s, 'SQLBolt practice'))
    s.get_by_role('button', name='Favorite').first.click(); check('favorite saved', seen(s, 'Saved to favorites') and sql('select count(*) from favorites') == '1')
    nav(s, 'library'); s.reload(); s.wait_for_load_state('networkidle'); s.get_by_label('All types').select_option('lecture'); s.get_by_label('All stages').select_option('2'); s.wait_for_load_state('networkidle')
    s.wait_for_function("document.querySelectorAll('article').length === 2"); check('library filters', True)
    with s.expect_download() as d: s.get_by_role('link', name='Download').first.click()
    check('sample PDF downloads', d.value.path().stat().st_size > 500)
    s.get_by_role('search').first.get_by_role('textbox').fill('VisuAl'); check('search suggestions', seen(s, 'VisuAlgo'))

    # academy progress
    nav(s, 'academy'); s.get_by_role('link', name=re.compile('^Python')).click(); s.get_by_role('button', name='Mark complete').first.click()
    check('learning progress tracked', seen(s, '8% complete'))

    # planner
    nav(s, 'planner'); s.get_by_role('tab', name='Exams').click(); s.get_by_label('Title').fill('Networks exam')
    s.get_by_label('Date and time').fill('2020-01-01T10:00'); s.get_by_role('button', name='Add').click()
    check('exam saved with deadline reminder', seen(s, 'Due within 3 days or overdue'))
    s.get_by_role('checkbox', name='Completed').check(); check('completion status saved', db_is('select done from study_tasks', 't'))

    # feedback, project
    nav(s, 'support'); s.get_by_label('Message').fill('Please add more networking notes.'); s.get_by_role('button', name='Send').click()
    check('feedback stored', seen(s, 'Your message was received'))
    png = f'{SHOTS}/shot.png'; s.screenshot(path=png, clip={'x': 0, 'y': 0, 'width': 400, 'height': 225})
    nav(s, 'projects'); s.get_by_role('button', name='Submit your project').click()
    s.get_by_label('Project title').fill('Study Buddy'); s.get_by_label('Description').fill('A small web app that organises revision sessions.')
    s.get_by_label('GitHub link').fill('https://github.com/example/study-buddy'); s.get_by_label('Screenshot').set_input_files(png)
    s.get_by_role('button', name='Send for review').click()
    check('project submitted as pending', seen(s, 'Waiting for review'))
    check('pending project hidden from public', api('/rest/v1/projects')[1] == [])

    # admin
    a = newpage(); signup(a, 'Test Admin', 'admin@example.com')
    sql("update profiles set role='admin' where email='admin@example.com'"); a.reload(); a.wait_for_load_state('networkidle')
    nav(a, 'admin'); check('admin overview statistics', seen(a, 'Recent activity') and seen(a, 'Projects to review'))
    a.screenshot(path=f'{SHOTS}/admin.png')
    nav(a, 'admin/subjects'); a.get_by_role('button', name='Add new').click(); a.get_by_label('Name', exact=True).fill('Compilers'); a.get_by_label('Stage').select_option('3'); a.get_by_role('button', name='Save').click()
    check('admin creates subject', db_is("select count(*) from subjects where name='Compilers'", '1'))
    nav(a, 'admin/resources'); a.get_by_role('button', name='Add new').click(); a.get_by_label('Title').fill('Uploaded lecture'); a.get_by_label('Type').select_option('lecture')
    a.get_by_label('Upload file').set_input_files('public/samples/sample-lecture.pdf'); a.get_by_role('button', name='Save').click()
    check('admin uploads a file', db_is("select file_path is not null from resources where title='Uploaded lecture'", 't'))
    nav(s, 'library'); s.reload(); s.get_by_label('Search the library').fill('Uploaded lecture'); s.wait_for_function("document.querySelectorAll('article').length === 1")
    with s.expect_download() as d: s.get_by_role('link', name='Download').click()
    check('student downloads uploaded file', d.value.path().stat().st_size > 500)
    nav(a, 'admin/questions'); a.get_by_role('button', name='Add new').click(); a.get_by_label('Quiz').select_option('20000000-0000-0000-0000-000000000002')
    a.get_by_label('Question').fill('A tree with no nodes is called?'); a.get_by_label('Choices').fill('Empty\nFull'); a.get_by_label('Correct choice').fill('1'); a.get_by_role('button', name='Save').click()
    check('admin adds quiz question', db_is("select correct_index from questions where prompt like 'A tree with%'", '0'))
    nav(a, 'admin/announcements'); a.get_by_role('button', name='Add new').click(); a.get_by_label('Title').fill('Exam timetable posted'); a.get_by_label('Category').select_option('academic'); a.get_by_role('button', name='Save').click()
    check('admin publishes announcement', db_is("select count(*) from announcements where title='Exam timetable posted'", '1'))
    nav(a, 'admin/projects'); a.get_by_role('button', name='Approve').click(); check('admin approves project', db_is('select status from projects', 'approved'))
    nav(s, 'projects'); check('approved project is public with screenshot', seen(s, 'Study Buddy') and s.locator('article img').evaluate('i => i.complete && i.naturalWidth > 0'))
    nav(s, 'notifications'); s.reload(); check('student notified', seen(s, 'Exam timetable posted') and seen(s, 'was approved'))
    s.get_by_role('button', name='Mark all as read').click(); s.wait_for_timeout(2000); check('notifications marked read', int(sql('select count(*) from notification_reads')) >= 2)
    nav(a, 'admin/users'); a.get_by_label('Role student@example.com').select_option('editor'); check('admin changes a role', db_is("select role from profiles where email='student@example.com'", 'editor'))
    nav(s, 'admin'); s.reload(); s.wait_for_load_state('networkidle')
    check('editor sees content tools only', seen(s, 'Content editor') and s.get_by_role('tab', name='Users').count() == 0)
    nav(a, 'admin/feedback'); a.get_by_role('button', name='Mark resolved').click(); check('feedback resolved', db_is('select status from feedback', 'resolved'))

    # sign out / in, mobile, Arabic, dark
    nav(s, 'dashboard'); s.get_by_role('button', name='Sign out').click(); s.wait_for_timeout(500)
    nav(s, 'login'); s.get_by_label('Email').fill('student@example.com'); s.get_by_label('Password').fill('wrong'); s.get_by_role('button', name='Sign in').last.click()
    check('wrong password shows error', seen(s, 'Invalid login credentials'))
    s.get_by_label('Password').fill('password123'); s.get_by_role('button', name='Sign in').last.click(); s.wait_for_url('**/#/dashboard'); check('sign in works', True)
    nav(s, ''); check('menu button hidden on desktop', not s.get_by_role('button', name='Menu').is_visible())
    s.wait_for_timeout(600); s.screenshot(path=f'{SHOTS}/home.png')
    m = newpage(390, 844)
    wide = []
    for h in ['', 'subjects', 'academy', 'library', 'quizzes', 'projects', 'news', 'career', 'support', 'about', 'login']:
        nav(m, h)
        if m.evaluate('document.documentElement.scrollWidth') > 390: wide.append(h or 'home')
    check(f'no horizontal scroll on phone width {wide}', not wide)
    nav(m, ''); m.wait_for_timeout(600); m.screenshot(path=f'{SHOTS}/mobile.png')
    m.get_by_role('button', name='Menu').click(); m.get_by_role('link', name='Library', exact=True).first.click(); check('mobile menu navigates', '#/library' in m.url)
    nav(m, ''); m.get_by_role('button', name='العربية').click(); m.get_by_role('button', name='الوضع الليلي').click()
    check('Arabic RTL and dark mode', m.evaluate("document.documentElement.dir === 'rtl' && document.documentElement.classList.contains('dark')") and m.evaluate('document.documentElement.scrollWidth') <= 390)
    m.screenshot(path=f'{SHOTS}/mobile-ar-dark.png')
    check(f'no JavaScript errors {errors[:2]}', not errors)
    br.close()
print(f'\n{sum(results)}/{len(results)} checks passed')
raise SystemExit(0 if all(results) else 1)
