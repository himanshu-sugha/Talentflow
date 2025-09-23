# TalentFlow - Mini Hiring Platform

A comprehensive React-based hiring platform that allows HR teams to manage jobs, candidates, and assessments with a modern, intuitive interface.


## 🛠️ Technical Stack

- **Frontend**: React 18 with JavaScript (ES6+)
- **Routing**: React Router v6
- **State Management**: React Context API + Local State
- **Database**: IndexedDB with Dexie.js
- **API Mocking**: MSW (Mock Service Worker)
- **UI Components**: Custom components with Tailwind CSS
- **Drag & Drop**: React Beautiful DnD
- **Forms**: React Hook Form
- **Notifications**: React Hot Toast
- **Icons**: Lucide React
- **Data Generation**: Faker.js

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/himanshu-sugha/Talentflow
   cd talentflow
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```
## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:
```env
REACT_APP_API_BASE_URL=http://localhost:3001
REACT_APP_ENABLE_MSW=true
```

### MSW Configuration
The application uses MSW for API mocking with:
- **Artificial Latency**: 200-1200ms random delays
- **Error Simulation**: configurable via `REACT_APP_MSW_ERROR_RATE` (set to `0` for demos)
- **Realistic Data**: Faker.js generated seed data


## 🚀 Features

### Jobs Management
- **Jobs Board**: List, create, edit, and archive job postings
- **Drag & Drop Reordering**: Reorder jobs with optimistic updates and rollback on failure
- **Advanced Filtering**: Search by title, filter by status, and sort by various criteria
- **Deep Linking**: Direct URLs to specific jobs (`/jobs/:jobId`)
- **Pagination**: Server-like pagination with configurable page sizes

### Candidates Management
- **Virtualized List**: Handle 1000+ candidates with smooth scrolling
- **Advanced Search**: Search by name, email with real-time filtering
- **Kanban Board**: Drag candidates between stages (Applied → Screen → Tech → Offer → Hired/Rejected)
- **Candidate Profiles**: Detailed candidate information with activity timeline
- **Notes System**: Add notes with @mentions support
- **Stage Management**: Move candidates through hiring pipeline

### Assessments System
- **Assessment Builder**: Create custom assessments with multiple question types
- **Live Preview**: Real-time preview of assessment forms
- **Question Types**: 
  - Single Choice
  - Multiple Choice
  - Short Text
  - Long Text
  - Numeric (with range validation)
  - File Upload
- **Form Validation**: Client-side validation with error handling
- **Conditional Questions**: Show/hide questions based on previous answers
- **Response Storage**: Local storage of candidate responses


## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── JobModal.js     # Job creation/editing modal
│   ├── Pagination.js   # Pagination component
│   ├── KanbanBoard.js  # Drag & drop kanban board
│   ├── Timeline.js     # Activity timeline
│   ├── NoteModal.js    # Add notes modal
│   ├── QuestionBuilder.js # Assessment question builder
│   └── AssessmentPreview.js # Live assessment preview
├── contexts/           # React Context providers
│   ├── DatabaseContext.js # IndexedDB management
│   └── MSWContext.js   # API mocking setup
├── mocks/              # API mock handlers
│   └── handlers.js     # MSW request handlers
├── pages/              # Main application pages
│   ├── JobsBoard.js    # Jobs listing page
│   ├── JobDetail.js    # Individual job page
│   ├── CandidatesList.js # Candidates listing
│   ├── CandidateProfile.js # Candidate details
│   ├── AssessmentBuilder.js # Assessment creation
│   └── AssessmentForm.js # Assessment taking form
├── types/              # Constants and enums
│   └── index.js        # Application constants
├── App.js              # Main application component
└── index.js            # Application entry point
```



### Available Scripts

- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests
- `npm eject` - Eject from Create React App

## 🏗️ Architecture

### Data Flow
1. **API Layer**: MSW intercepts API calls and simulates server responses
2. **Context Layer**: React Context provides global state management
3. **Database Layer**: IndexedDB stores data locally for offline support
4. **Component Layer**: React components handle UI and user interactions

### State Management
- **Global State**: Database context for data persistence
- **Local State**: React hooks for component-specific state
- **Form State**: React Hook Form for form management
- **URL State**: React Router for navigation state

### Data Persistence
- **Primary**: IndexedDB for offline-first approach
- **Secondary**: MSW for API simulation
- **Fallback**: Local state for immediate UI updates

## 🎯 Key Features Implementation

### Drag & Drop Reordering
- **Jobs**: Reorder with optimistic updates and rollback
- **Candidates**: Move between stages in kanban board
- **Questions**: Reorder within and between sections

### Virtualization
- **Candidates List**: Handle 1000+ items with react-window
- **Performance**: Smooth scrolling and efficient rendering

### Form Validation
- **Client-side**: React Hook Form with custom validation rules
- **Real-time**: Immediate feedback on form errors
- **Conditional**: Show/hide questions based on answers

### Offline Support
- **IndexedDB**: Local data storage
- **Sync**: Automatic sync when online
- **Fallback**: Graceful degradation when offline




## 🔒 Resilience & Error Handling

- Worker readiness gating + one-time retry for first API calls in `JobsBoard`, `CandidatesList`, `CandidateProfile` to avoid race before SW attaches.
- Local fallbacks:
  - Jobs/candidates: falls back to IndexedDB data if network fails
  - Candidate stage change: on 404 (seed mismatch), updates locally and appends a timeline entry
  - Assessment save: if PUT fails, persists locally and continues
  - Assessment form: auto-creates a minimal local assessment if missing, so page never blocks



## 🧪 How to Verify Functionality Quickly

1) Jobs
- Create job → appears at top; archive/unarchive; drag to reorder → reload, order persists

2) Candidates
- Search/filter in list; switch to Kanban and drag between stages → toast success
- Open a candidate → profile and timeline load; add a short note (>=2 chars) → appears immediately

3) Assessments
- From candidate → Quick Actions → Take Assessment → form opens (auto-seeded if missing)
- Builder: add sections/questions, set conditional visibility, preview
- Form: required/numeric/max length validations; conditional questions show/hide as answers change
- Submit → response stored in IndexedDB


## 📊 Data Models

### Job
```javascript
{
  id: string,
  title: string,
  slug: string,
  status: 'active' | 'archived',
  tags: string[],
  order: number,
  createdAt: Date,
  updatedAt: Date
}
```

### Candidate
```javascript
{
  id: string,
  name: string,
  email: string,
  stage: 'applied' | 'screen' | 'tech' | 'offer' | 'hired' | 'rejected',
  jobId: string,
  createdAt: Date,
  updatedAt: Date
}
```

### Assessment
```javascript
{
  jobId: string,
  sections: [
    {
      id: string,
      title: string,
      questions: [
        {
          id: string,
          type: 'single_choice' | 'multi_choice' | 'short_text' | 'long_text' | 'numeric' | 'file_upload',
          question: string,
          required: boolean,
          options?: string[],
          placeholder?: string,
          min?: number,
          max?: number,
          maxLength?: number,
          acceptedTypes?: string[],
          maxSize?: string
        }
      ]
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```







## 🔮 Future Enhancements

- [ ] User authentication and authorization
- [ ] Calendar integration




---






