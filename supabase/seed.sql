-- SAMPLE content (not an official curriculum). Edit or delete it from the Admin dashboard.
insert into public.subjects (id, stage_id, name, name_ar, description, sort_order) values
 ('10000000-0000-0000-0000-000000000001',1,'Sample: Programming Fundamentals','نموذج: أساسيات البرمجة','Variables, control flow, functions and problem solving.',1),
 ('10000000-0000-0000-0000-000000000002',1,'Sample: Computer Organization','نموذج: تنظيم الحاسوب','Number systems, logic gates and how a CPU works.',2),
 ('10000000-0000-0000-0000-000000000003',2,'Sample: Data Structures','نموذج: هياكل البيانات','Arrays, linked lists, stacks, queues and trees.',1),
 ('10000000-0000-0000-0000-000000000004',2,'Sample: Object-Oriented Programming','نموذج: البرمجة كائنية التوجه','Classes, inheritance and polymorphism.',2),
 ('10000000-0000-0000-0000-000000000005',3,'Sample: Databases','نموذج: قواعد البيانات','Relational design and SQL.',1),
 ('10000000-0000-0000-0000-000000000006',3,'Sample: Computer Networks','نموذج: شبكات الحاسوب','Layers, addressing and protocols.',2),
 ('10000000-0000-0000-0000-000000000007',4,'Sample: Artificial Intelligence','نموذج: الذكاء الاصطناعي','Search, knowledge representation and machine learning.',1),
 ('10000000-0000-0000-0000-000000000008',4,'Sample: Graduation Project','نموذج: مشروع التخرج','Planning, research methods and presentation.',2);

insert into public.resources (subject_id, stage_id, title, description, type, url)
select s.id, s.stage_id, 'Sample lecture: ' || replace(s.name,'Sample: ',''), 'Placeholder PDF to replace with the real lecture.', 'lecture', 'samples/sample-lecture.pdf' from public.subjects s;
insert into public.resources (subject_id, stage_id, title, description, type, url)
select ('10000000-0000-0000-0000-00000000000' || n)::uuid, st, t, d, ty, u from (values
 (1,1,'Study notes: loops and functions','Sample notes to replace.','notes','samples/sample-lecture.pdf'),
 (1,1,'C++ language reference','Community reference for the language and library.','link','https://en.cppreference.com/'),
 (1,1,'CS50 on YouTube','Introductory computer science lectures.','channel','https://www.youtube.com/@cs50'),
 (1,1,'Video search: C++ for beginners','Pick a course that suits you.','video','https://www.youtube.com/results?search_query=c%2B%2B+for+beginners'),
 (1,1,'Practice: C++ problems','Solve small exercises online.','practice','https://exercism.org/tracks/cpp'),
 (3,2,'VisuAlgo','Animated data structures and algorithms.','link','https://visualgo.net/'),
 (5,3,'SQLBolt practice','Interactive SQL lessons.','practice','https://sqlbolt.com/'),
 (6,3,'Summary: network layers','Sample summary to replace.','summary','samples/sample-lecture.pdf'),
 (7,4,'freeCodeCamp on YouTube','Long-form programming courses.','channel','https://www.youtube.com/@freecodecamp')
) v(n,st,t,d,ty,u);
insert into public.resources (title, description, type, url) values
 ('Open textbooks in computer science','Freely licensed books.','book','https://open.umn.edu/opentextbooks/subjects/computer-science'),
 ('arXiv: Computer Science','Research preprints.','research','https://arxiv.org/archive/cs'),
 ('Sample seminar outline','Example structure for a seminar.','seminar','samples/sample-lecture.pdf'),
 ('Project ideas collection','Community list of build-your-own projects.','project_ref','https://github.com/codecrafters-io/build-your-own-x');

with p(n, title, docs, b, i, a) as (values
 (1,'C++','https://en.cppreference.com/','syntax, variables and loops','pointers, classes and the STL','templates, memory management and concurrency'),
 (2,'Python','https://docs.python.org/3/tutorial/','syntax, lists and functions','modules, files and classes','decorators, async code and testing'),
 (3,'Java','https://dev.java/learn/','types and control flow','OOP and collections','streams and concurrency'),
 (4,'HTML','https://developer.mozilla.org/en-US/docs/Web/HTML','page structure and links','forms and semantic elements','accessibility and SEO'),
 (5,'CSS','https://developer.mozilla.org/en-US/docs/Web/CSS','selectors and the box model','Flexbox and Grid','animation and design systems'),
 (6,'JavaScript','https://javascript.info/','variables and functions','the DOM and async requests','modules, performance and patterns'),
 (7,'SQL','https://www.postgresql.org/docs/current/tutorial.html','SELECT and filtering','joins and grouping','indexes and transactions'),
 (8,'Computer Networks','https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics','layers and IP addresses','subnetting and routing','network security'),
 (9,'Artificial Intelligence','https://developers.google.com/machine-learning/crash-course','search and basic concepts','machine learning models','neural networks'),
 (10,'Web Development','https://developer.mozilla.org/en-US/docs/Learn_web_development','HTML, CSS and JavaScript basics','APIs and databases','authentication and deployment')
), ins as (
 insert into public.learning_paths (title, description, sort_order)
 select title, 'From ' || b || ' to ' || a || '.', n from p returning id, sort_order)
insert into public.path_items (path_id, level, kind, title, url, sort_order)
select ins.id, l.level, k.kind,
  case k.kind when 'video' then 'Watch: ' when 'resource' then 'Read: ' when 'exercise' then 'Practice: ' else 'Mini project: build something using ' end || l.topic,
  case k.kind when 'video' then 'https://www.youtube.com/results?search_query=' || replace(replace(replace(p.title,'+','%2B'),' ','+'),'#','%23') || '+' || l.level
              when 'resource' then p.docs end,
  l.o * 10 + k.o
from p join ins on ins.sort_order = p.n
cross join lateral (values ('beginner',p.b,1),('intermediate',p.i,2),('advanced',p.a,3)) l(level,topic,o)
cross join (values ('video',1),('resource',2),('exercise',3),('project',4)) k(kind,o);

insert into public.quizzes (id, subject_id, title, duration_minutes, question_count) values
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Programming basics',5,5),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003','Data structures check',5,4),
 ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000006','Networking essentials',5,4);
insert into public.questions (quiz_id, prompt, options, correct_index, explanation)
select ('20000000-0000-0000-0000-00000000000' || q)::uuid, p, o::jsonb, c, e from (values
 (1,'What is 7 % 3 in C++?','["1","2","3","0"]',0,'% gives the remainder: 7 = 2*3 + 1.'),
 (1,'Which loop always runs its body at least once?','["for","while","do-while","range-for"]',2,'do-while tests the condition after the body.'),
 (1,'Which type holds true or false?','["int","bool","char","float"]',1,'bool is the boolean type.'),
 (1,'What does a function with return type void return?','["0","null","No value","An empty string"]',2,'void means no value is returned.'),
 (1,'What is the index of the first array element in C++?','["0","1","-1","It varies"]',0,'Arrays are zero-indexed.'),
 (1,'Which operator tests equality?','["=","==","!=","<="]',1,'= assigns, == compares.'),
 (2,'Which structure is last-in, first-out?','["Queue","Stack","Array","Graph"]',1,'A stack removes the newest item first.'),
 (2,'Which structure is first-in, first-out?','["Stack","Tree","Queue","Heap"]',2,'A queue removes the oldest item first.'),
 (2,'Binary search requires the data to be:','["Sorted","Unique","Numeric","Linked"]',0,'It halves a sorted range.'),
 (2,'Time to access an array element by index is:','["O(n)","O(log n)","O(1)","O(n²)"]',2,'The address is computed directly.'),
 (3,'Which protocol translates domain names to IP addresses?','["HTTP","DNS","FTP","SMTP"]',1,'DNS resolves names.'),
 (3,'How many bits are in an IPv4 address?','["16","32","64","128"]',1,'IPv4 uses 32 bits.'),
 (3,'Which transport protocol guarantees ordered delivery?','["UDP","IP","TCP","ARP"]',2,'TCP sequences and retransmits.'),
 (3,'A router works mainly at which OSI layer?','["Physical","Data link","Network","Application"]',2,'Routers forward by IP address.')
) v(q,p,o,c,e);

insert into public.announcements (title, body, category, important, event_date) values
 ('Welcome to CS Portal','This is a sample announcement. Administrators can edit or delete it.','news',true,null),
 ('Sample: Git and GitHub workshop','Example workshop entry with a made-up date.','workshop',false,current_date + 14),
 ('Sample: Student project day','Example event entry with a made-up date.','event',false,current_date + 30);
