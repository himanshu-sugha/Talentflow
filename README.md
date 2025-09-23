# TalentFlow - Mini Hiring Platform

A comprehensive React-based hiring platform that allows HR teams to manage jobs, candidates, and assessments with a modern, intuitive interface.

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

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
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

4. **Open your browser**
   Navigate to `http://localhost:3000`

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

## ✅ Feature Coverage & Decisions

### Candidates
- Virtualized list with client-side search and stage filter
- Kanban board with drag-and-drop stage transitions
- Candidate profile with timeline and quick notes (2+ chars)
- Resilient updates: on 404/worker race, falls back to local IndexedDB update with timeline entry

### Jobs
- List, search, filter, sort, pagination
- Create, edit, archive/unarchive
- Drag-and-drop reorder with optimistic UI and server rollback

### Assessments
- Builder per job: sections add/delete/reorder; question types: single, multi, short, long, numeric (min/max), file upload stub
- Live preview pane
- Conditional visibility: "Show only if question … equals …" (multi-select supported via includes)
- Persist builder state and responses in IndexedDB
- Form validation: required, max length, numeric min/max
- From Candidate → Quick Actions → Take Assessment auto-creates a starter assessment if missing

## 🧠 Why These Choices

- MSW (Mock Service Worker): realistic API without a backend; keeps UI code close to production patterns while enabling latency/error simulation.
- IndexedDB via Dexie: local-first persistence, survives reloads and network loss; allows write-through caching patterns.
- React Contexts: clean separation for database and MSW readiness; consumers wait until contexts are ready.
- react-window: performant rendering for 1000+ candidates.
- react-beautiful-dnd: accessible, reliable drag-and-drop for jobs and kanban.
- react-hook-form: lightweight, performant form state and validation.
- Tailwind CSS: fast, consistent UI implementation.

## 🌐 Running With Mocks in Production

Environment variables (set in Vercel → Project Settings → Environment Variables):
- `REACT_APP_ENABLE_MSW=true` → enables MSW even in production
- `REACT_APP_MSW_ERROR_RATE=0` → disables random POST/PATCH failures for stable demos

Service worker routing:
- `vercel.json` excludes `mockServiceWorker.js` from SPA rewrites so registration works in production.

Verify on a deployed build:
- DevTools → Application → Service Workers → `mockServiceWorker.js` active
- Network tab shows `/api/*` requests as “(from ServiceWorker)”

## 🔒 Resilience & Error Handling

- Worker readiness gating + one-time retry for first API calls in `JobsBoard`, `CandidatesList`, `CandidateProfile` to avoid race before SW attaches.
- Local fallbacks:
  - Jobs/candidates: falls back to IndexedDB data if network fails
  - Candidate stage change: on 404 (seed mismatch), updates locally and appends a timeline entry
  - Assessment save: if PUT fails, persists locally and continues
  - Assessment form: auto-creates a minimal local assessment if missing, so page never blocks

## 🧭 Navigation Deep Links

- `/jobs` — Jobs board
- `/jobs/:jobId` — Job detail
- `/candidates` — Candidates list (list/kanban toggle)
- `/candidates/:id` — Candidate profile with timeline & quick actions
- `/assessments/:jobId` — Assessment builder
- `/assessments/:jobId/form` — Candidate-facing assessment form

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

## 🐛 Known Issues & Tips

- If first navigation to a candidate “spins” but a refresh fixes it, it’s typically a service worker timing issue. We gate on readiness and retry once; a hard reload ensures the worker is active.
- Keep `REACT_APP_MSW_ERROR_RATE=0` for demos; raise it in Preview if you want to test error UX.

## 📦 Tech Stack Summary

- React 18, React Router v6
- Context API (Database, MSW)
- Dexie (IndexedDB), MSW
- react-window, react-beautiful-dnd, react-hook-form
- Tailwind CSS, lucide-react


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




## 🧪 Testing

### Manual Testing
1. **Jobs Management**: Create, edit, archive, and reorder jobs
2. **Candidates**: Search, filter, and move through stages
3. **Assessments**: Build and take assessments
4. **Offline**: Test offline functionality

### Test Scenarios
- [ ] Create a new job with tags
- [ ] Reorder jobs using drag & drop
- [ ] Search candidates by name/email
- [ ] Move candidate through stages
- [ ] Add notes to candidates
- [ ] Build assessment with multiple question types
- [ ] Take assessment and submit responses
- [ ] Test offline/online sync


## 🔮 Future Enhancements

- [ ] User authentication and authorization
- [ ] Calendar integration




---






