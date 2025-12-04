# 🧠 AI Resume Builder - Functional Requirements

## 📋 Project Information

**Tech Stack:**
- **Backend:** Laravel
- **Frontend:** React with Inertia.js
- **AI Integration:** OPENAI API
- **Development Environment:** Laragon
- **Authentication:** Laravel Sanctum
- **Testing:** Pest

---

## 🎯 Project Overview

The AI Resume Builder is a web application that enables users to create professional resumes with AI-powered content suggestions. Users can register, manage multiple resumes, edit sections with live previews, and generate professional content using the OpenAI API.

---

## 🧩 Core Features

### 🔐 Feature 1: User Authentication
- Email-based registration and login system
- Secure password storage and validation
- Token-based authentication using Laravel Sanctum
- User session management
- Logout functionality

### 🧱 Feature 2: Resume CRUD Operations
- Create multiple resumes with unique titles
- View list of all user's resumes
- Edit existing resumes
- Delete resumes
- Resume data is user-specific and protected

### ✍️ Feature 3: Live Resume Preview
- Real-time preview of resume as user inputs data
- Split-screen interface (form on left, preview on right)
- Instant updates without page refresh

### 🎨 Feature 4: Theme Customization
- Multiple color scheme options
- Apply theme to entire resume
- Preview theme before applying

### 🤖 Feature 5: AI-Powered Content Generation
- Professional summary generation via OpenAI API
- Job experience description generation
- Multiple AI-generated options for user selection
- Context-aware suggestions based on job level (Fresh Grad, Junior, Mid-Level)

### 📚 Feature 6: Multi-Section Resume Builder
- Personal Information section
- Professional Summary section
- Work Experience section (multiple entries)
- Education section (multiple entries)
- Skills section with proficiency ratings

### 💾 Feature 7: Export and Share
- PDF export functionality
- Print-ready format
- Shareable resume link generation

---

## 🔄 User Flow & Functional Requirements

### **Step 1: User Authentication**

#### Registration Flow
- **FR-1.1:** System shall provide a registration form with the following fields:
  - Full Name (required, max 255 characters)
  - Email Address (required, valid email format, unique)
  - Password (required, minimum 8 characters)
  - Password Confirmation (required, must match password)

- **FR-1.2:** System shall validate all input fields before account creation

- **FR-1.3:** System shall hash passwords before storing in database

- **FR-1.4:** System shall send email verification upon successful registration

#### Login Flow
- **FR-1.5:** System shall provide a login form with:
  - Email Address (required)
  - Password (required)
  - Remember Me option

- **FR-1.6:** System shall authenticate user credentials against database

- **FR-1.7:** System shall generate and store authentication token using Laravel Sanctum

- **FR-1.8:** System shall redirect authenticated users to dashboard

#### Logout Flow
- **FR-1.9:** System shall provide logout functionality

- **FR-1.10:** System shall invalidate user session and tokens upon logout

---

### **Step 2: Dashboard - Resume Management**

#### View Resumes
- **FR-2.1:** System shall display all resumes created by authenticated user

- **FR-2.2:** Each resume card shall show:
  - Resume title
  - Creation date
  - Last modified date
  - Thumbnail preview (if available)

- **FR-2.3:** System shall provide sorting options (by date, by name)

#### Create Resume
- **FR-2.4:** System shall provide "Create New Resume" button on dashboard

- **FR-2.5:** System shall prompt user for resume title when creating new resume

- **FR-2.6:** System shall create resume record associated with authenticated user

- **FR-2.7:** System shall redirect user to resume builder after creation

#### Edit Resume
- **FR-2.8:** System shall provide "Edit" button for each resume

- **FR-2.9:** System shall load existing resume data into builder

- **FR-2.10:** System shall maintain resume version history (optional)

#### Delete Resume
- **FR-2.11:** System shall provide "Delete" button for each resume

- **FR-2.12:** System shall show confirmation dialog before deletion

- **FR-2.13:** System shall permanently remove resume from database upon confirmation

---

### **Step 3: Personal Information & Live Preview**

#### Personal Information Form
- **FR-3.1:** System shall provide form fields for:
  - First Name (required)
  - Last Name (required)
  - Job Title (required)
  - Address (optional)
  - Phone Number (optional, format validation)
  - Email Address (required, valid email format)

- **FR-3.2:** System shall validate all required fields before allowing progress

- **FR-3.3:** System shall auto-save data periodically (every 30 seconds)

#### Live Preview
- **FR-3.4:** System shall display resume preview on right side of screen

- **FR-3.5:** System shall update preview in real-time as user types

- **FR-3.6:** Preview shall render data in professional resume format

#### Navigation
- **FR-3.7:** System shall provide "Next" button to proceed to theme selection

- **FR-3.8:** System shall save current progress before navigation

---

### **Step 4: Theme Selection**

- **FR-4.1:** System shall provide at least 5 color theme options

- **FR-4.2:** Each theme shall include:
  - Primary color
  - Secondary color
  - Text color
  - Accent color

- **FR-4.3:** System shall show preview of each theme on hover

- **FR-4.4:** System shall apply selected theme to live preview

- **FR-4.5:** System shall save theme preference with resume

- **FR-4.6:** System shall provide "Previous" and "Next" navigation buttons

---

### **Step 5: Professional Summary with AI**

#### Manual Input
- **FR-5.1:** System shall provide rich text editor for summary input

- **FR-5.2:** Editor shall support basic formatting (bold, italic, bullet points)

- **FR-5.3:** System shall enforce character limit (500 characters recommended)

#### AI Generation
- **FR-5.4:** System shall provide "Generate from AI" button

- **FR-5.5:** Upon clicking, system shall send request to OpenAI API with:
  - User's job title
  - Experience level context
  - Industry (if available)

- **FR-5.6:** System shall receive and display 3 summary options:
  - Fresh Graduate version
  - Junior Level version
  - Mid-Level version

- **FR-5.7:** Each AI-generated option shall be:
  - Professionally written
  - Tailored to experience level
  - 50-100 words in length

- **FR-5.8:** User shall be able to select one of the AI suggestions

- **FR-5.9:** Selected summary shall populate the text editor

- **FR-5.10:** User shall be able to edit AI-generated content

- **FR-5.11:** System shall update live preview with summary

---

### **Step 6: Professional Experience**

#### Add/Manage Experience Entries
- **FR-6.1:** System shall allow adding multiple work experience entries

- **FR-6.2:** Each experience entry shall include:
  - Position Title (required)
  - Company Name (required)
  - City (optional)
  - State (optional)
  - Start Date (required, month/year format)
  - End Date (optional, "Present" checkbox)
  - Job Description (rich text editor)

- **FR-6.3:** System shall validate date ranges (end date after start date)

- **FR-6.4:** System shall automatically calculate duration

#### AI-Generated Job Descriptions
- **FR-6.5:** Each experience entry shall have "Generate from AI" button

- **FR-6.6:** System shall send to OpenAI API:
  - Position title
  - Company name
  - Duration of employment

- **FR-6.7:** AI shall generate professional job description with:
  - 3-5 bullet points
  - Action-oriented language
  - Quantifiable achievements (when possible)

- **FR-6.8:** User can edit AI-generated description

#### Entry Management
- **FR-6.9:** System shall provide "Add Another Experience" button

- **FR-6.10:** System shall provide "Remove" button for each entry

- **FR-6.11:** System shall allow reordering entries (drag-and-drop or up/down arrows)

- **FR-6.12:** Experience entries shall appear in live preview immediately

---

### **Step 7: Education**

#### Add/Manage Education Entries
- **FR-7.1:** System shall allow adding multiple education entries

- **FR-7.2:** Each education entry shall include:
  - University/Institution Name (required)
  - Degree (required, e.g., Bachelor's, Master's)
  - Major/Field of Study (required)
  - City, State (optional)
  - Start Date (required, month/year)
  - End Date (optional, month/year or "Expected")
  - Description (optional, rich text editor)
  - GPA (optional)

- **FR-7.3:** System shall validate date ranges

- **FR-7.4:** System shall calculate or allow input of graduation status

#### Entry Management
- **FR-7.5:** System shall provide "Add Another Education" button

- **FR-7.6:** System shall provide "Remove" button for each entry

- **FR-7.7:** System shall allow reordering entries

- **FR-7.8:** Education entries shall appear in live preview immediately

---

### **Step 8: Skills**

#### Add/Manage Skills
- **FR-8.1:** System shall allow adding multiple skills

- **FR-8.2:** Each skill entry shall include:
  - Skill Name (required, e.g., "React", "Project Management")
  - Proficiency Level (required, 1-5 star rating)
  - Category (optional, e.g., "Technical", "Soft Skills")

- **FR-8.3:** System shall provide autocomplete suggestions for common skills

- **FR-8.4:** System shall allow users to rate skill level with:
  - Star rating (1-5 stars)
  - Or percentage slider (0-100%)

#### Entry Management
- **FR-8.5:** System shall provide "Add Skill" button

- **FR-8.6:** System shall provide "Remove" button for each skill

- **FR-8.7:** System shall allow grouping skills by category

- **FR-8.8:** Skills shall appear in live preview with visual rating indicators

---

### **Step 9: Finalization & Export**

#### Final Review
- **FR-9.1:** System shall provide full-page preview of completed resume

- **FR-9.2:** System shall allow switching between different theme views

- **FR-9.3:** System shall provide "Edit Section" links for quick corrections

- **FR-9.4:** System shall validate all required sections are completed

#### PDF Export
- **FR-9.5:** System shall provide "Download as PDF" button

- **FR-9.6:** PDF shall maintain exact formatting of preview

- **FR-9.7:** PDF shall be optimized for ATS (Applicant Tracking Systems)

- **FR-9.8:** PDF filename shall include: UserName_Resume_Date.pdf

#### Print Functionality
- **FR-9.9:** System shall provide "Print" button

- **FR-9.10:** Print layout shall be optimized for standard letter size (8.5" x 11")

- **FR-9.11:** System shall remove unnecessary UI elements in print view

#### Share Link
- **FR-9.12:** System shall provide "Generate Share Link" button

- **FR-9.13:** System shall create unique, secure URL for resume

- **FR-9.14:** Shared resume shall be view-only

- **FR-9.15:** System shall allow user to:
  - Enable/disable sharing
  - Regenerate share link
  - Set expiration date (optional)

- **FR-9.16:** Shared resume shall be accessible without authentication

---

## 🔒 Security Requirements

### Authentication & Authorization
- **SR-1:** All API endpoints shall require authentication except public share links

- **SR-2:** Users shall only access their own resumes

- **SR-3:** System shall implement rate limiting on AI API calls

- **SR-4:** System shall validate and sanitize all user inputs

### Data Protection
- **SR-5:** System shall encrypt sensitive data at rest

- **SR-6:** System shall use HTTPS for all communications

- **SR-7:** System shall implement CSRF protection

- **SR-8:** System shall prevent SQL injection attacks

---

## 🎨 UI/UX Requirements

### Responsive Design
- **UR-1:** Application shall be fully responsive (mobile, tablet, desktop)

- **UR-2:** Resume builder shall adapt for smaller screens with collapsible preview

- **UR-3:** Forms shall be touch-friendly on mobile devices

### Accessibility
- **UR-4:** Application shall meet WCAG 2.1 Level AA standards

- **UR-5:** All interactive elements shall be keyboard accessible

- **UR-6:** Form fields shall have proper labels and error messages

### Performance
- **UR-7:** Pages shall load within 3 seconds on average connection

- **UR-8:** Live preview updates shall occur within 100ms of input

- **UR-9:** AI generation shall complete within 10 seconds

---

## 🧪 Testing Requirements

### Unit Tests
- **TR-1:** All model methods shall have unit tests

- **TR-2:** All utility functions shall have unit tests

- **TR-3:** Code coverage shall be minimum 80%

### Feature Tests
- **TR-4:** All user flows shall have end-to-end tests

- **TR-5:** Authentication flows shall be thoroughly tested

- **TR-6:** CRUD operations shall have comprehensive tests

### Integration Tests
- **TR-7:* OpenAI API integration shall be tested with mock data

- **TR-8:** PDF generation shall be tested for accuracy

---

## 📊 Data Models

### User
- id
- name
- email
- email_verified_at
- password
- remember_token
- timestamps

### Resume
- id
- user_id (foreign key)
- title
- theme_id
- status (draft, published)
- share_token (nullable, unique)
- share_enabled (boolean)
- share_expires_at (nullable)
- timestamps

### PersonalInfo
- id
- resume_id (foreign key)
- first_name
- last_name
- job_title
- address
- phone
- email
- summary
- timestamps

### Experience
- id
- resume_id (foreign key)
- position_title
- company_name
- city
- state
- start_date
- end_date (nullable)
- is_current (boolean)
- description
- order
- timestamps

### Education
- id
- resume_id (foreign key)
- institution_name
- degree
- major
- city
- state
- start_date
- end_date (nullable)
- description
- gpa (nullable)
- order
- timestamps

### Skill
- id
- resume_id (foreign key)
- skill_name
- proficiency_level (1-5)
- category (nullable)
- order
- timestamps

---

## 🔌 API Integration

### OpenAI API Endpoints

#### Generate Summary
- **Endpoint:** POST `/api/ai/generate-summary`
- **Input:** { jobTitle, experienceLevel }
- **Output:** { summaries: [fresh, junior, mid] }

#### Generate Job Description
- **Endpoint:** POST `/api/ai/generate-experience`
- **Input:** { positionTitle, companyName, duration }
- **Output:** { description: string }

---

## 🚀 Deployment Requirements

- **DR-1:** Application shall be deployable on Laragon for local development

- **DR-2:** Application shall include database migration scripts

- **DR-3:** Application shall include seeder for sample data

- **DR-4:** Environment variables shall be documented in .env.example

- **DR-5:** Application shall include setup instructions in README

---

## 📝 Development Phases

### Phase 1: Foundation (Week 1)
- Project setup with Laravel + React
- Database design and migrations
- Authentication implementation

### Phase 2: Core Features (Week 2-3)
- Dashboard and resume CRUD
- Personal information form
- Live preview functionality

### Phase 3: Advanced Features (Week 4-5)
- All resume sections (Experience, Education, Skills)
- Theme customization
- AI integration with OpenAI API

### Phase 4: Export & Polish (Week 6)
- PDF generation
- Share link functionality
- UI/UX refinements
- Testing and bug fixes

---

## 📚 Technical Constraints

- Must use Laravel 11.x
- Must use React 18.x
- Must use Inertia.js for SPA functionality
- Must use Tailwind CSS for styling
- Must use Pest for testing
- Must integrate with OpenAI API
- Must support modern browsers (Chrome, Firefox, Safari, Edge - latest 2 versions)

---

## 🎯 Success Criteria

1. ✅ Users can register and authenticate securely
2. ✅ Users can create and manage multiple resumes
3. ✅ Live preview updates in real-time
4. ✅ AI generates contextually relevant content
5. ✅ Resumes can be exported as professional PDFs
6. ✅ Resumes can be shared via unique links
7. ✅ Application is responsive across all devices
8. ✅ All tests pass with 80%+ coverage
9. ✅ Application loads quickly and performs smoothly
10. ✅ Code follows Laravel and React best practices

---

*Last Updated: November 5, 2025*
