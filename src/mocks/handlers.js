import { rest } from 'msw';
import { faker } from '@faker-js/faker';
import { v4 as uuidv4 } from 'uuid';
import { JOB_STATUS, CANDIDATE_STAGES, QUESTION_TYPES } from '../types';

// Helper function to add artificial latency
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to decide error rate for mocks
const getErrorRate = () => {
  const isDev = typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'development';
  const mswEnabled = typeof process !== 'undefined' && process.env && String(process.env.REACT_APP_ENABLE_MSW).toLowerCase() === 'true';
  const envRateRaw = typeof process !== 'undefined' && process.env && process.env.REACT_APP_MSW_ERROR_RATE;
  const envRate = envRateRaw != null ? parseFloat(envRateRaw) : undefined;
  if (!Number.isFinite(envRate)) {
    // If MSW is enabled (dev or explicitly enabled in prod), default to 0 for stability
    // Otherwise default to 0.1 to simulate occasional failures
    return (isDev || mswEnabled) ? 0 : 0.1;
  }
  return Math.min(Math.max(envRate, 0), 1);
};

// Helper function to simulate random errors
const shouldError = () => Math.random() < getErrorRate();

// Helper function to get random latency
const getRandomLatency = () => Math.floor(Math.random() * 1000) + 200; // 200-1200ms

// In-memory storage (simulates server state)
let jobs = [];
let candidates = [];
let assessments = {};
let assessmentResponses = {};
let timeline = [];

// Initialize with seed data
const initializeSeedData = () => {
  // Generate a smaller set of seed jobs for easier testing
  jobs = Array.from({ length: 8 }, (_, i) => ({
    id: uuidv4(),
    title: faker.person.jobTitle(),
    slug: faker.helpers.slugify(faker.person.jobTitle()).toLowerCase(),
    status: faker.datatype.boolean() ? JOB_STATUS.ACTIVE : JOB_STATUS.ARCHIVED,
    tags: faker.helpers.arrayElements([
      'Frontend', 'Backend', 'Full Stack', 'DevOps', 'Design', 'Marketing',
      'Sales', 'Management', 'Senior', 'Junior', 'Remote', 'On-site'
    ], { min: 1, max: 4 }),
    order: i,
    createdAt: faker.date.past(),
    updatedAt: faker.date.recent()
  }));

  // Generate 1000 candidates
  candidates = Array.from({ length: 1000 }, () => ({
    id: uuidv4(),
    name: faker.person.fullName(),
    email: faker.internet.email(),
    stage: faker.helpers.arrayElement(Object.values(CANDIDATE_STAGES)),
    jobId: faker.helpers.arrayElement(jobs).id,
    createdAt: faker.date.past(),
    updatedAt: faker.date.recent()
  }));

  // Generate 3 assessments with 10+ questions each
  const jobIds = jobs.slice(0, 3).map(job => job.id);
  jobIds.forEach(jobId => {
    const sections = [
      {
        id: uuidv4(),
        title: 'General Information',
        questions: [
          {
            id: uuidv4(),
            type: QUESTION_TYPES.SHORT_TEXT,
            question: 'What is your full name?',
            required: true,
            placeholder: 'Enter your full name'
          },
          {
            id: uuidv4(),
            type: QUESTION_TYPES.SHORT_TEXT,
            question: 'What is your email address?',
            required: true,
            placeholder: 'Enter your email'
          },
          {
            id: uuidv4(),
            type: QUESTION_TYPES.SINGLE_CHOICE,
            question: 'How many years of experience do you have?',
            required: true,
            options: ['0-1 years', '2-3 years', '4-5 years', '6-10 years', '10+ years']
          }
        ]
      },
      {
        id: uuidv4(),
        title: 'Technical Skills',
        questions: [
          {
            id: uuidv4(),
            type: QUESTION_TYPES.MULTI_CHOICE,
            question: 'Which programming languages do you know?',
            required: true,
            options: ['JavaScript', 'Python', 'Java', 'C++', 'Go', 'Rust', 'TypeScript', 'PHP']
          },
          {
            id: uuidv4(),
            type: QUESTION_TYPES.NUMERIC,
            question: 'Rate your JavaScript skills from 1-10',
            required: true,
            min: 1,
            max: 10
          },
          {
            id: uuidv4(),
            type: QUESTION_TYPES.LONG_TEXT,
            question: 'Describe your most challenging project',
            required: true,
            placeholder: 'Tell us about a project that was particularly challenging...'
          }
        ]
      },
      {
        id: uuidv4(),
        title: 'Behavioral Questions',
        questions: [
          {
            id: uuidv4(),
            type: QUESTION_TYPES.SINGLE_CHOICE,
            question: 'How do you handle tight deadlines?',
            required: true,
            options: [
              'I prioritize tasks and work efficiently',
              'I communicate with stakeholders about realistic timelines',
              'I work extra hours to meet deadlines',
              'I delegate tasks when possible'
            ]
          },
          {
            id: uuidv4(),
            type: QUESTION_TYPES.LONG_TEXT,
            question: 'Tell us about a time you had to learn something new quickly',
            required: true,
            placeholder: 'Describe the situation, your approach, and the outcome...'
          },
          {
            id: uuidv4(),
            type: QUESTION_TYPES.FILE_UPLOAD,
            question: 'Upload your resume (PDF, DOC, DOCX)',
            required: true,
            acceptedTypes: ['.pdf', '.doc', '.docx'],
            maxSize: '5MB'
          }
        ]
      }
    ];

    assessments[jobId] = {
      jobId,
      sections,
      createdAt: faker.date.past(),
      updatedAt: faker.date.recent()
    };
  });

  // Generate timeline entries for candidates
  candidates.forEach(candidate => {
    const entries = Array.from({ length: faker.number.int({ min: 1, max: 5 }) }, (_, i) => ({
      id: uuidv4(),
      candidateId: candidate.id,
      stage: Object.values(CANDIDATE_STAGES)[i] || candidate.stage,
      note: faker.lorem.sentence(),
      createdAt: faker.date.past(),
      userId: 'hr-user-1'
    }));
    timeline.push(...entries);
  });
};

// Initialize seed data
initializeSeedData();

export const handlers = [
  // Jobs endpoints
  rest.get('/api/jobs', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const url = new URL(req.url);
    const search = url.searchParams.get('search') || '';
    const status = url.searchParams.get('status') || '';
    const tag = url.searchParams.get('tag') || '';
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20');
    const sort = url.searchParams.get('sort') || 'order';

    let filteredJobs = jobs;

    // Apply filters
    if (search) {
      filteredJobs = filteredJobs.filter(job => 
        job.title.toLowerCase().includes(search.toLowerCase()) ||
        job.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()))
      );
    }

    if (status) {
      filteredJobs = filteredJobs.filter(job => job.status === status);
    }

    if (tag) {
      filteredJobs = filteredJobs.filter(job => job.tags.includes(tag));
    }

    // Apply sorting
    if (sort === 'title') {
      filteredJobs.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === 'createdAt') {
      filteredJobs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      filteredJobs.sort((a, b) => a.order - b.order);
    }

    // Apply pagination
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedJobs = filteredJobs.slice(startIndex, endIndex);

    return res(ctx.json({
      data: paginatedJobs,
      pagination: {
        page,
        pageSize,
        total: filteredJobs.length,
        totalPages: Math.ceil(filteredJobs.length / pageSize)
      }
    }));
  }),

  // Slug uniqueness check
  rest.get('/api/jobs/check-slug', async (req, res, ctx) => {
    const url = new URL(req.url);
    const slug = url.searchParams.get('slug') || '';
    const excludeId = url.searchParams.get('excludeId') || '';
    const exists = jobs.some(j => j.slug === slug && j.id !== excludeId);
    return res(ctx.json({ exists }));
  }),

  rest.post('/api/jobs', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const jobData = await req.json();
    // Idempotency: if a job with the same slug exists, return it
    if (jobData.slug) {
      const existing = jobs.find(j => j.slug === jobData.slug);
      if (existing) {
        return res(ctx.status(200), ctx.json(existing));
      }
    }

    // Place new job at the top by setting order = 0 and shifting others
    jobs = jobs.map(j => ({ ...j, order: (j.order ?? 0) + 1 }));

    const newJob = {
      id: uuidv4(),
      ...jobData,
      order: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    jobs.unshift(newJob);
    return res(ctx.status(201), ctx.json(newJob));
  }),

  rest.patch('/api/jobs/:id', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const { id } = req.params;
    const updates = await req.json();
    const jobIndex = jobs.findIndex(job => job.id === id);

    if (jobIndex === -1) {
      return res(ctx.status(404), ctx.json({ error: 'Job not found' }));
    }

    jobs[jobIndex] = {
      ...jobs[jobIndex],
      ...updates,
      updatedAt: new Date()
    };

    return res(ctx.json(jobs[jobIndex]));
  }),

  rest.patch('/api/jobs/:id/reorder', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Failed to reorder jobs' }));
    }

    const { id } = req.params;
    const { toOrder } = await req.json();

    const jobIndex = jobs.findIndex(job => job.id === id);
    if (jobIndex === -1) {
      return res(ctx.status(404), ctx.json({ error: 'Job not found' }));
    }

    // Update order
    jobs[jobIndex].order = toOrder;
    jobs.sort((a, b) => a.order - b.order);

    return res(ctx.json({ success: true }));
  }),

  // Candidates endpoints
  rest.get('/api/candidates', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const url = new URL(req.url);
    const search = url.searchParams.get('search') || '';
    const stage = url.searchParams.get('stage') || '';
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('pageSize') || '50');

    let filteredCandidates = candidates;

    // Apply filters
    if (search) {
      filteredCandidates = filteredCandidates.filter(candidate => 
        candidate.name.toLowerCase().includes(search.toLowerCase()) ||
        candidate.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (stage) {
      filteredCandidates = filteredCandidates.filter(candidate => candidate.stage === stage);
    }

    // Apply pagination
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedCandidates = filteredCandidates.slice(startIndex, endIndex);

    return res(ctx.json({
      data: paginatedCandidates,
      pagination: {
        page,
        pageSize,
        total: filteredCandidates.length,
        totalPages: Math.ceil(filteredCandidates.length / pageSize)
      }
    }));
  }),

  rest.post('/api/candidates', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const candidateData = await req.json();
    const newCandidate = {
      id: uuidv4(),
      ...candidateData,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    candidates.push(newCandidate);
    return res(ctx.status(201), ctx.json(newCandidate));
  }),

  // Get single candidate
  rest.get('/api/candidates/:id', async (req, res, ctx) => {
    await delay(getRandomLatency());
    const { id } = req.params;
    const candidate = candidates.find(c => c.id === id);
    if (!candidate) {
      return res(ctx.status(404), ctx.json({ error: 'Candidate not found' }));
    }
    return res(ctx.json(candidate));
  }),

  rest.patch('/api/candidates/:id', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const { id } = req.params;
    const updates = await req.json();
    const candidateIndex = candidates.findIndex(candidate => candidate.id === id);

    if (candidateIndex === -1) {
      return res(ctx.status(404), ctx.json({ error: 'Candidate not found' }));
    }

    candidates[candidateIndex] = {
      ...candidates[candidateIndex],
      ...updates,
      updatedAt: new Date()
    };

    return res(ctx.json(candidates[candidateIndex]));
  }),

  rest.get('/api/candidates/:id/timeline', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const { id } = req.params;
    const candidateTimeline = timeline
      .filter(entry => entry.candidateId === id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res(ctx.json(candidateTimeline));
  }),

  // Get single job
  rest.get('/api/jobs/:id', async (req, res, ctx) => {
    await delay(getRandomLatency());
    const { id } = req.params;
    const job = jobs.find(j => j.id === id);
    if (!job) {
      return res(ctx.status(404), ctx.json({ error: 'Job not found' }));
    }
    return res(ctx.json(job));
  }),

  // Assessments endpoints
  rest.get('/api/assessments/:jobId', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const { jobId } = req.params;
    const assessment = assessments[jobId];

    if (!assessment) {
      return res(ctx.status(404), ctx.json({ error: 'Assessment not found' }));
    }

    return res(ctx.json(assessment));
  }),

  rest.put('/api/assessments/:jobId', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const { jobId } = req.params;
    const assessmentData = await req.json();

    assessments[jobId] = {
      ...assessmentData,
      jobId,
      updatedAt: new Date()
    };

    return res(ctx.json(assessments[jobId]));
  }),

  rest.post('/api/assessments/:jobId/submit', async (req, res, ctx) => {
    await delay(getRandomLatency());
    
    if (shouldError()) {
      return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
    }

    const { jobId } = req.params;
    const responseData = await req.json();

    const responseId = uuidv4();
    assessmentResponses[responseId] = {
      id: responseId,
      assessmentId: jobId,
      ...responseData,
      submittedAt: new Date()
    };

    return res(ctx.status(201), ctx.json({ id: responseId }));
  })
];

