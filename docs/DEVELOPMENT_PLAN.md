# Murshid development plan

Prepared for Ali Alwosaibi (team lead), 17 September 2026. Version 1.0 (draft for review).

> This is the plan as the team wrote it before the build, kept as a record of how features were chosen. Some names changed during development. The "Student Pulse" dashboard, for example, became "My university journey". The [README](../README.md) and the [setup guide](SETUP_GUIDE.md) describe what the current version includes.

Track 1: A difference in student life

This is a review document written before implementation. It covers the steps we will work on, improvements to the current features, and the proposed new features and pages, with each point explained separately.

## 1. Executive summary

The hackathon asks for solutions that cover the student's whole journey, from admission to graduation. The strongest entry for the competition is one platform with a single AI assistant, rather than 13 separate tools. The assistant understands the student's question and routes it automatically to the right "agent" (academic advising, schedules, library, career, mental health, and so on). The platform also has dashboards for the responsible offices at the university: the advisor, the health staff, the library, security, and co-op training.

### What we will deliver in this entry

- Improvements to two existing features: the academic advisor, and the study companion (by replacing the current model with Claude Haiku 4.5).
- New features that cover items 2 to 13 of the hackathon requirements, built to different depths according to priority.
- 3 required pages (health and mental health staff, a digital library with two interfaces, a campus map) and additional proposed pages.
- New ideas for item 14 that give us an edge with the judging panel.
- A phased implementation plan and a demo script ready for the panel.

### Contents

1. Executive summary
2. Proposed technical architecture
3. Features 1 to 13 (each feature separately)
4. Additional innovative ideas (item 14)
5. Required and proposed pages
6. Privacy, security and AI ethics
7. Phased implementation plan
8. Demo script for the judging panel

## 2. Proposed technical architecture

### 2.1 One unified assistant (orchestrator) instead of several bots

The student gets one chat interface. Every message passes through a routing layer that identifies the intent and then calls the right tool through Claude's Tool Use feature. For example, "I want to register Math 2 and Physics 1 without a clash" goes to the scheduling tool, and "Where is Building 22, Room 104?" goes to the map tool.

| Layer | Description |
|---|---|
| User interface | The current site plus new pages, with full Arabic (RTL) and English support, dark and light modes, and a mobile-friendly layout. |
| Server (Backend / API) | Receives requests, keeps the Claude API key on the server only (it is never placed in the browser), and manages permissions. |
| AI layer | Claude Haiku 4.5 (`claude-haiku-4-5`) as the main model. It is fast and low cost, and it can read images and PDF files, which matters for explaining lecture slides. A Sonnet model can be used for the harder tasks only, such as in-depth CV analysis. |
| Knowledge base (RAG) | An index of university regulations, study plans, course descriptions, library books, grants and so on, so the assistant answers from university sources and cites them instead of guessing. |
| Database | Students, courses and sections, buildings and rooms, books, grants, opportunities, alerts, support requests. |
| Internet of Things (IoT) | Simulated devices (an ESP32, or a simulator such as Wokwi) send their data over MQTT to the security and occupancy dashboard. |

### 2.2 Roles and permissions (RBAC)

| Role | What they see |
|---|---|
| Student | The assistant, schedule, map, library, grants, opportunities, CV, study companion, emergency button. |
| Academic advisor | Their list of students, academic risk indicators, study plans, appointments. |
| Counselor / health staff | Only the alerts the student agreed to share, appointment requests, the follow-up log. |
| Librarian | Adding and managing books, demand statistics and forecasting. |
| Security and safety | Emergency reports, a live map, room occupancy. |
| Training provider / companies | Posting training opportunities and reviewing matching applicants. |
| System administrator | Everything above, plus data management and overall statistics. |

Why Claude Haiku 4.5? It can be added to the project. This needs an API key from the Claude Console (platform.claude.com), with the model called from the server. It is cheap: about $1 per million input tokens and $5 per million output tokens at the time this plan was written, though the pricing page should be checked. It also supports prompt caching, which lowers the cost when a student asks about the same file more than once.

## 3. Features (each feature separately)

Each feature below lists the goal, what we will build, suggestions for improving it and making it stand out, and the data it needs. The priority line shows how important the feature is and whether it is new or an improvement to an existing one.

### 1. Academic advising chatbot

Priority: high (MVP). Type: improvement to an existing feature.

Goal: an AI advisor that knows the student's study plan and record, suggests courses, and spots the risk of academic struggle early.

What we will build:

- Connect the assistant to the study plan of each major (prerequisites, credit hours, required and elective courses).
- Recommend courses for next semester based on what the student has completed, the prerequisites, and the maximum credit hours.
- An academic risk indicator (low, medium or high) based on GPA and its trend, academic warnings, absences, repeated failures, and the number of credit hours remaining.
- A personalized graduation plan that shows the semesters left until graduation, with alternatives (a summer term, a heavier load).
- An academic advisor dashboard that lists at-risk students, with "Book appointment" and "Send message" buttons.

Suggested improvements:

- A "What if?" calculator: how much do I need this semester to raise my GPA to 3.0?
- An explanation of each recommendation (explainable AI), for example: "I suggested this course because it is a prerequisite for three later courses."
- Citing the source when answering questions about regulations (the article number in the Study and Examinations Regulations).
- Automatic reminders for the drop, add and withdrawal deadlines.

Data and requirements: study plans, student records (sample data for the demo), the Study and Examinations Regulations.

### 2. Mental health and wellbeing companion

Priority: high (MVP). Type: new feature.

Goal: light daily support, early detection of signs of stress, and a connection to the counselor or health staff so they can take the right action.

What we will build:

- A quick daily or weekly mood check-in (icons and a short question), plus breathing exercises and tips on sleep and on managing exam stress.
- An early warning system that, with the student's consent, collects signals such as repeated low mood, falling grades, rising absences, and words in the chat that suggest distress.
- Three escalation levels: (1) self-help tips, (2) a suggestion to book an appointment with the counselor, (3) an urgent alert to the relevant staff, with the approved emergency numbers shown at once.
- Booking an appointment with the counselor or the clinic from inside the chat.
- A link to the medical and mental health staff page (described in section 5).

Suggested improvements:

- The assistant does not diagnose or treat. Its role is support and guidance only, and the student is told this clearly.
- Explicit consent from the student before any data is shared with the staff, with an option to ask for support anonymously.
- A fixed crisis protocol, not left to the model, that appears immediately when risk words are detected.
- Aggregated, anonymous reports for the university (for example, stress rising during exam week) to help plan awareness campaigns.

Data and requirements: sample data, the list of counselors and their available times, the emergency numbers approved by the university.

> This is the most sensitive feature in the project. It must be built carefully, and its messages should be reviewed by a mental health professional if possible. Judging panels value this kind of awareness highly.

### 3. Smart schedule optimizer (conflict-free timetables)

Priority: high (MVP). Type: new feature.

Goal: during registration, the student types the courses they want, and the system searches every available section and returns timetables with no clashes.

What we will build:

- Input through chat, for example: "I want to register MATH 201, PHYS 101, ENGL 102."
- A search algorithm (constraint solver) that tries combinations of sections and rules out time clashes, full sections, unmet prerequisites, and loads above the maximum credit hours.
- The best 3 timetables shown as a visual weekly view. If no solution exists, the system explains why and suggests an alternative (another section, or postponing a course).
- Student preferences: no lectures before 8, days off, short gaps, nearby buildings.
- Course suggestions for the current semester taken from feature 1.

Suggested improvements:

- The algorithm is written in code (100% accurate), and the language model is used only to understand the student's request and explain the result. This keeps AI mistakes out of the class times.
- An alert when a seat opens in a full section.
- An "Export to calendar" button (an `.ics` file), with room locations linked to the map.
- Working out the distance between back-to-back lectures and warning the student if there is not enough time to get from one to the next.

Data and requirements: the file of offered sections (section number, days, time, room, available seats, lecturer).

### 4. Smart campus map

Priority: high (MVP). Type: new feature.

Goal: anyone at the university can find a building, room or administrative office by name or number.

What we will build:

- An interactive map (for example, Leaflet with OpenStreetMap, or an image of the campus plan) with a marker for each building.
- Smart search for queries like "Building 22, Room 104", "Admissions and Registration Office", "Deanship of Student Affairs", or a specific advisor's name.
- A page for each building listing floors, rooms, offices, working hours, and facilities (prayer room, restrooms, restaurant, elevator).
- Directions from the student's current location to the destination.
- Open to everyone at the university: students, faculty, staff and visitors.

Suggested improvements:

- An accessible route for people with disabilities (ramps and elevators), linked to feature 9.
- Study room occupancy shown live on the map, using the sensors from feature 10.
- A new student mode with an introductory tour and the places that matter in the first week (orientation).
- Automatic linking: tapping a lecture in the schedule opens the location of its room.
- An admin panel for updating buildings and rooms without writing code.

Data and requirements: building coordinates, and the names and numbers of rooms and offices (we can start with sample data for part of the campus).

### 5. Smart student matching system

Priority: medium. Type: new feature.

Goal: form compatible study groups, connect students with academic support, and suggest compatible roommates.

What we will build:

- A short compatibility profile: current courses, free times, study style, language, and the student's level in each course.
- Study groups: a matching algorithm that groups students in the same course whose free times overlap, while balancing their levels.
- Academic support: connecting a struggling student with a teaching assistant, office hours, or a top student through the peer tutoring program.
- Roommates: a questionnaire (sleep times, tidiness, quiet, interests) that produces a compatibility percentage and explains it.

Suggested improvements:

- Sharing data is entirely optional, and students talk inside the platform without revealing their phone numbers.
- Suggesting a place and time to meet (an empty study room, using feature 10).
- Incentive points for top students who help their classmates, counted as volunteer hours.

Data and requirements: compatibility questionnaires, student schedules.

### 6. Smart library assistant

Priority: high (MVP). Type: new feature.

Goal: help students find the books and sources that suit their major or research topic, and help the librarian plan.

What we will build:

- Semantic search: a student types "I want references on machine learning in medicine" and finds books even when the words do not match exactly.
- Recommendations based on the student's major, registered courses, and the books they have browsed.
- A short summary of each book and why it suits the student, linked to the relevant course.
- Demand forecasting for the librarian: books likely to see higher demand (before exams, or based on course enrollment numbers), so extra copies can be provided.
- Two pages: a student page for browsing and reserving, and an admin page for adding books (described in section 5).

Suggested improvements:

- When a book is added, the AI generates its summary, keywords, classification and related courses automatically, which saves the librarian time.
- A research assistant that suggests search terms, generates citations (APA or IEEE), and links to the databases the university subscribes to.
- A waiting list, with an alert when the book becomes available.

Data and requirements: the book catalog (title, author, classification, copies, link to the electronic copy), and borrowing records for forecasting.

### 7. Grants and financial aid matcher

Priority: medium. Type: new feature.

Goal: show students the grants and aid they qualify for, so they do not have to search dozens of sources, and help them apply.

What we will build:

- A database of grants and aid. Internal options include merit awards, allowances, interest-free loans, the student fund and exemptions. External options include programs from organizations and companies, and scholarships to study abroad.
- An eligibility engine that matches each grant's conditions against the student's profile: GPA, major, level, credit hours, and financial or social circumstances (disclosed voluntarily).
- Results in three groups: eligible, partly eligible (with what is missing), and not eligible.
- A list of the documents each grant requires, and deadline reminders.
- An urgent aid request that goes directly to the Deanship of Student Affairs.

Suggested improvements:

- Help with writing the motivation letter, with a reminder that the text should come from the student's own experience.
- A "path to the grant": if your GPA is 3.4 and the grant needs 3.5, the system shows what you need this semester (linked to the "What if?" calculator).
- An admin page for adding grants and their conditions in a structured format.

Data and requirements: a list of grants and their conditions (sample data for the demo).

### 8. Career readiness bot

Priority: medium. Type: new feature.

Goal: connect what the student is studying with their career goal, and suggest what to work on, step by step.

What we will build:

- The student sets a career goal (for example, data analyst or cybersecurity engineer).
- A career roadmap that goes from the required skills to suitable electives, then professional certifications, then suggested projects.
- An opportunity radar listing training courses, competitions, hackathons, volunteer programs and workshops related to the major, added by the university and its partners.
- A mock job interview through chat, with an assessment and feedback.

Suggested improvements:

- A career readiness score (a percentage) that goes up with each skill, certificate or training the student adds.
- Direct links to the CV builder (feature 13) and the training matcher (feature 12), so the three form one connected "career path".
- Personalized weekly alerts about the newest opportunities.

Data and requirements: the list of skills for each career path, and opportunities (added by the admin or partners).

### 9. Accessibility assistant for people with disabilities

Priority: medium. Type: new feature.

Goal: make the platform and the university easier to use for people with visual, hearing or mobility disabilities and for those with learning difficulties.

What we will build:

- A platform that meets WCAG 2.2: screen reader support, keyboard navigation, high contrast, larger text.
- Text-to-speech and speech-to-text in Arabic and English, so students can talk to the assistant by voice.
- Course content converted into accessible formats. Claude uses its image reading to describe drawings and diagrams in slides (alt text) and simplifies long passages.
- A learning difficulties mode with a dyslexia-friendly font, content split into chunks, and bullet-point summaries.
- Accommodation requests: a form for extra exam time, a nearby room, or facilities, sent to the disability center.
- Accessible routes on the map (ramps, elevators, reserved parking).

Suggested improvements:

- A fixed "Accessibility" button on every page that saves the user's preferences.
- Visual and vibration alerts in place of sound for people with hearing disabilities (linked to the devices in feature 10).
- Captions for recorded lectures, as a future idea.

### 10. Campus safety with the Internet of Things

Priority: later phase / demo prototype. Type: new feature.

Goal: a safe campus, and live information about places to study.

What we will build:

- An emergency button in the app, plus a physical button (an ESP32 prototype), that sends the location straight to the security dashboard.
- Occupancy sensors for study rooms and the library (motion or head count), shown on the map in colors for available, moderate and full.
- A wearable device (a wristband) to support accessibility. It vibrates for alerts, detects falls, and sends an alert automatically.
- A security and safety dashboard with a live map of reports, the status of each report, and response times.

Suggested improvements:

- For the hackathon, simulating the devices is enough (Wokwi, or a script that sends data over MQTT). If one real device is available, it would make a very strong impression in the demo.
- Broadcasting general emergency alerts (evacuation, weather) to all users.
- A "Walk with me" feature that temporarily shares the student's location with security when they move around campus at night.

### 11. Study companion powered by Claude Haiku 4.5

Priority: high (MVP). Type: improvement to an existing feature.

Goal: fix the earlier version of this feature, whose model performed poorly, and make it able to explain and simplify lecture slides properly.

What we will build:

- Replace the current model with Claude Haiku 4.5, called through the Claude API from the server.
- File upload: PDFs go in directly, while PowerPoint files are converted to PDF or images before sending, because the model reads text and images together (diagrams and equations).
- Slide-by-slide explanations, such as "Explain slide 7 to me like I'm a beginner", with real-life examples.
- Explanation levels (simplified, intermediate, advanced) in Arabic, English, or a mix of the two (the term in English and the explanation in Arabic).
- Study tools: a summary, flashcards, multiple-choice questions with marking and explanations, a mind map, and a practice test before the exam.
- The slide number cited with every answer, so the student can check it and errors go down.
- Writing and language support: proofreading and improving academic writing in Arabic and English.

Suggested improvements:

- Prompt caching to keep the file cached and cut cost and response time for repeated questions.
- Streaming the answer as it is generated, so the response feels instant.
- A "Socratic tutor" mode that guides the student with questions instead of giving the answer directly, to support academic integrity.
- Tracking weak points from practice test answers and sending them to the academic advisor (with the student's consent).
- A daily usage limit per student to control cost.

Data and requirements: a Claude API key (from platform.claude.com), and the file size and page count limits given in Claude's documentation.

### 12. Co-op and summer training matcher

Priority: medium. Type: new feature.

Goal: show students the training opportunities that fit them best, based on their major, GPA, completed credit hours, skills and experience.

What we will build:

- A companies portal: a page where organizations post their opportunities (major, minimum GPA, skills, city, duration).
- A match percentage for each opportunity, with an explanation such as: "85% match. Missing: Power BI."
- Applying through the platform with the CV generated in feature 13, and tracking the application's status.
- A dashboard for the college's training unit to follow its trainees and the host organizations.

Suggested improvements:

- About LinkedIn: LinkedIn's jobs API is restricted to approved partners, and its terms do not allow automated scraping. The practical alternatives are (a) "Search on LinkedIn" buttons that open a ready-made search by major and city, (b) a "Sign in with LinkedIn" option to import basic profile data if that permission is available, and (c) opportunities added by hand by the training unit or partners.
- Alerting a student when an opportunity that matches them closely is posted.
- Reviews of training organizations by past students (checked by the unit before they are published).

Data and requirements: student data, and posted opportunities (sample data for the demo).

### 13. AI CV builder

Priority: medium. Type: new feature.

Goal: a professional CV built from the student's real record, with a gap analysis against job market requirements.

What we will build:

- Automatic filling from the academic record, projects, courses, volunteering and activities recorded on the platform.
- Professional wording of achievements, in Arabic and English, in a style that works with applicant tracking systems (ATS).
- Gap analysis: the student pastes a job ad or picks a career path, and the system shows the skills they have, the ones they are missing, and how to get them (linked to feature 8).
- Several templates and PDF export.
- A CV quality score with feedback the student can act on.

Suggested improvements:

- A version tailored to each job with one click.
- A generated cover letter and a suggested LinkedIn profile (summary and headline).
- A public e-portfolio with a link the student can share with companies.

## 4. Additional innovative ideas (item 14)

The recommendation is to build only two or three ideas from this list, starting with the first and second, and to mention the rest under "future plans" in the presentation.

| Idea | Description |
|---|---|
| Unified "Student Pulse" dashboard | A home page that shows the student everything in one place: today's lectures and where they are, upcoming tasks, the GPA indicator, new opportunities, their mood, and library alerts. This page shows the judges that the features are connected to each other. |
| Agentic AI | With the student's approval, the assistant takes actions as well as answering questions: it books the advisor appointment, reserves a book, adds a lecture to the calendar, or applies for an opportunity. This is currently a strong trend in how AI projects are judged. |
| Smart weekly summary | A message every Sunday covering the week ahead: deadlines, exams, new opportunities, and a study tip. |
| Used books and supplies marketplace | Students swap and sell books and supplies, and the platform suggests the books needed for their registered courses. |
| Carpooling | Connects students from the same neighborhood to cut costs and traffic, with verification through university email only, and privacy options. |
| Clubs and events | Club and event recommendations based on interests, with volunteer hours added automatically to the skills record and the CV. |
| Lost and found | Students report lost items with a photo, and the AI matches the description of the lost item against found items. |
| Services and requests center | Requesting services (a student status letter, a technical problem, housing maintenance) through chat, with request tracking. |
| Restaurant and parking crowding | Sensors or estimates that show peak times at the restaurant and the car parks (an extension of feature 10). |
| Incentive system (gamification) | Points and badges for regular studying, helping classmates and attending events, to raise engagement with the platform. |
| New student assistant | A first-week orientation journey: a task list (university card, email, platforms), a map tour, and a group of classmates from the same major. |
| WhatsApp or Telegram channel | Access to the same assistant from the messaging app the student already uses (a future idea to mention in the presentation). |

## 5. Required and proposed pages

### 5.1 Required pages

| Page | Content |
|---|---|
| Medical and mental health staff page | Early warning alerts sorted by severity, appointment requests and a calendar, a follow-up file for each case (confidential notes), the action taken (contact, appointment, referral), anonymous statistics. Permissions are strict: the academic advisor cannot see this page. |
| Digital library (student interface) | Semantic search, recommendations, book details and summaries, reserving and borrowing, a reading list, the research assistant. |
| Digital library (admin interface) | Adding books (one at a time, or several at once by uploading an Excel file), automatic summaries and classification, managing copies and loans, a demand forecasting dashboard. |
| Campus map | Open to everyone at the university: search by building, room or office, routes, accessible routes, room occupancy, and an admin page for updating the data. |

### 5.2 Suggested additional pages

| Page | Reason |
|---|---|
| Academic advisor dashboard | Needed to complete the academic risk monitoring feature: the student list, risk indicator, appointments, messages. |
| Schedule planner | A visual page for feature 3 (showing and comparing the suggested timetables) next to the chat. |
| Career path | Brings career readiness, the CV builder and training opportunities together in one place. |
| Companies and training providers portal | For posting opportunities and reviewing applicants. |
| Grants and financial aid | For students (eligibility and applying) and for admins (adding grants and their conditions). |
| Security and safety center | A dashboard for live reports, IoT devices and room occupancy. |
| Disability services | Accommodation requests, and their follow-up by the relevant center. |
| Profile and settings | Data, accessibility and language preferences, and management of consents and privacy. |
| Notification center | All alerts in one place (appointments, opportunities, library, emergencies). |
| General admin and statistics dashboard | Platform impact metrics (number of users, academic risk rate, service usage). Very useful for convincing the judging panel of the platform's impact. |
| Clubs and events (optional) | If we choose the clubs idea from item 14. |

## 6. Privacy, security and AI ethics

- Compliance with the Kingdom's Personal Data Protection Law and with university policies, and we explain this in the presentation.
- Data minimization: we collect only what each feature needs, and health and mental health data is stored separately and encrypted.
- Explicit consent, which can be withdrawn, for every kind of data sharing (counselor, study groups, roommates).
- The Claude API key stays on the server only, and no identifying data the model does not need is sent to it.
- Human in the loop: sensitive decisions (academic risk classification, a mental health alert, final grant eligibility) are reviewed by a qualified staff member.
- Transparency: answers are labeled as AI-generated, the source is cited, and a "Report a wrong answer" button is available.
- Academic integrity: the study companion explains and coaches, and it does not complete graded assignments for the student.
- Sample data only in the demo, with no real student data.

## 7. Phased implementation plan

Phases are ordered by impact on the judging panel against effort. The durations can be adjusted to fit the hackathon deadline and the number of team members.

| Phase | Tasks | Output |
|---|---|---|
| 0: Preparation | Review the current code, set up the Claude API key, design the database and roles, prepare sample data (students, sections, buildings, books, grants, opportunities). | Architecture and demo data ready |
| 1: Foundation | The unified assistant (Tool Use), Claude Haiku 4.5 integration, the improved study companion (11), the improved academic advisor (1). | Core of the platform working |
| 2: High-impact features | Schedule optimizer (3), smart map (4), the library and both its pages (6), the mental health companion and the staff page (2). | All required pages ready |
| 3: Career and financial path | Career readiness (8), CV builder (13), training matcher (12), grants matcher (7). | Career path page and grants |
| 4: Community and accessibility | Student matching (5), accessibility (9), the "Student Pulse" dashboard and the AI agent (item 14). | A complete, connected platform |
| 5: Internet of Things | Simulation of the emergency button and occupancy sensors (10), and the security dashboard. | Live device demo |
| 6: Polish and presentation | Full testing, design and mobile improvements, an accessibility check, the presentation, a short video, a rehearsal of the demo script. | Final version ready for submission |

Tip: if time runs short, features 1, 2, 3, 4, 6 and 11, together with the required pages, make a strong version on their own, and the rest can be shown as prototypes or future plans. A few features done in depth and done well are better than 13 shallow ones.

## 8. Demo script for the judging panel

One story about a fictional student, Sara, shows how the parts of the platform connect, in 3 to 5 minutes:

1. Sara opens "Student Pulse". She has a lecture in 20 minutes; she taps it, and the map opens with a route to the room.
2. She asks the assistant: "I want to register 4 courses next semester with no clashes and no lectures on Thursday." The assistant shows 3 ready timetables.
3. She uploads the slides from a difficult lecture. Claude Haiku 4.5 explains a slide that has a complex diagram and generates 5 review questions.
4. She writes that she is stressed and not sleeping well. The wellbeing companion gives her tips and suggests an appointment with the counselor; we switch to the staff page and see the request.
5. We switch to the academic advisor dashboard, where Sara appears with a medium risk indicator and a clear reason.
6. She opens the career path and sets her goal as "data analyst". The platform shows her skills gap, then a training opportunity with an 85% match, then a generated CV she can apply with directly.
7. To close, pressing the emergency button (a real device or a simulation) makes the report appear immediately on the security dashboard, and then we show the impact dashboard.
