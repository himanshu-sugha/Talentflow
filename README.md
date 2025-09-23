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
- **Error Simulation**: 5-10% error rate on write operations
- **Realistic Data**: Faker.js generated seed data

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

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Vercel
1. Install Vercel CLI: `npm i -g vercel`
2. Run: `vercel`
3. Follow the prompts

### Deploy to Netlify
1. Build the project: `npm run build`
2. Upload the `build` folder to Netlify
3. Configure redirects for client-side routing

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

## 🐛 Known Issues

1. **React Beautiful DnD**: Deprecated library, consider migrating to @dnd-kit
2. **File Upload**: Currently stubbed, needs actual file handling
3. **Authentication**: No user authentication system
4. **Real-time Updates**: No WebSocket implementation

## 🔮 Future Enhancements

- [ ] User authentication and authorization
- [ ] Real-time collaboration
- [ ] Advanced analytics and reporting
- [ ] Email notifications
- [ ] Calendar integration
- [ ] Video interview scheduling
- [ ] AI-powered candidate matching
- [ ] Mobile app (React Native)

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit a pull request

## 📞 Support

For support and questions, please open an issue in the GitHub repository.

---

**Built with ❤️ for modern HR teams**




