# Progress: InternHub Build Log

Contract and progress tracking as defined in the specification.

## Part 1: Foundation
### Done
- **Design Tokens & System**: Paper (`#F7F3EA`), Surface (`#FFFDF8`), Ink (`#1F1A17`), Ink-Muted (`#6B6259`), Line (`#E4DCCB`), Chai (`#B4532A`), Leaf (`#2F6B4F`), Turmeric (`#A8741A`), Brick (`#A63D2F`).
- **Typography**: Newsreader (headings), Hanken Grotesk (interface), JetBrains Mono (scores, IDs, dates).
- **Base Primitives**: Button, Input, Select, Textarea, Checkbox, Card, Table, Badge, Dialog, Toast, Skeleton, EmptyState, Tabs.
- **RBAC & Auth Engine**: 5 roles (`student`, `guardian`, `college_admin`, `company`, `super_admin`), salted credentials, 6-digit OTP verification, audit logging, rate limiting.
- **RBAC Matrix Verification Suite**: Interactive validator.

## Part 2 & Part 3: Academic Profile & Guardian Verification
### Done
- **Academic Profiles**: Semester-wise SGPA, CGPA calculations, backlog tracking, course/branch mapping.
- **Certificate & Marksheet Storage**: Document records with MIME type and size enforcement (5 MB limit).
- **Guardian Verification Queue**: Faculty approval workflow with reviewer notes, approval/rejection audit logs, and status transitions (`PENDING` -> `VERIFIED` / `REJECTED`).
- **College Admin Workspace**: Department guardian management, faculty assignment, student mapping.

## Part 4: Assessment Engine & Rubric Grading
### Done
- **Question Banks**: 6 core technical domains (JavaScript, React, Python, SQL, Git, HTML/CSS) seeded with multi-tier difficulty questions (MCQ + short answer).
- **Proctored Engine**: Active timers, fullscreen tracking, question-by-question progress, and uncommitted response autosave.
- **Rubric-Based Evaluator**: Automated grading with injection detection (`FakeLLMClient`) returning structured feedback and criterion-level scores.
- **Cooldown Enforcement**: 14-day re-attempt limit calculated against previous attempt history.

## Part 5: Signature Intern Card
### Done
- **Live Reactive Card**: Dynamic aggregate of academic status (course, branch, verified CGPA) and skill score percentiles.
- **Verification Watermarks**: Verified institutional seal with guardian timestamp and security hash.
- **Dual Visual Modes**: Dense summary card for search & listing views, and full analytical passport view.

## Part 6: Company Portal & Verified Internship Matching
### Done
- **Company Profile Management**: Work email domain matching, CIN/GST verification state, size bands.
- **Internship Creation & Publishing**: Role attributes, work mode, stipend range, application deadlines, and required skill score benchmarks.
- **Super Admin Moderation**: Approval, suspension, and rejection lifecycle for corporate employers and institutions.
- **Internship Browser**: Multi-faceted filter system (work mode, target skills, city, keyword search) with live benchmark comparison against the student's verified Intern Card.
