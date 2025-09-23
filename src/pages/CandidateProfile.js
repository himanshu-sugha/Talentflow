import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Mail, Calendar, MapPin, Phone, Edit, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { useDatabase } from '../contexts/DatabaseContext';
import { useMSW } from '../contexts/MSWContext';
import { CANDIDATE_STAGES, CANDIDATE_STAGE_LABELS, CANDIDATE_STAGE_COLORS } from '../types';
import Timeline from '../components/Timeline';
import NoteModal from '../components/NoteModal';

const CandidateProfile = () => {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  const { db, isReady } = useDatabase();
  const { isReady: isMSWReady } = useMSW();
  const [candidate, setCandidate] = useState(null);
  const [job, setJob] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [quickNote, setQuickNote] = useState('');
  const [isAddingQuickNote, setIsAddingQuickNote] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!isReady || !isMSWReady) return;
      try {
        setLoading(true);
        await Promise.all([fetchCandidate(), fetchTimeline()]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [isReady, isMSWReady, candidateId]);

  const fetchCandidate = async () => {
    try {
      setLoading(true);
      
      // Try to fetch from API first
      let response = await fetch(`/api/candidates/${candidateId}`);
      if (!response.ok && isMSWReady) {
        await new Promise(r => setTimeout(r, 300));
        response = await fetch(`/api/candidates/${candidateId}`);
      }
      if (response.ok) {
        const candidateData = await response.json();
        setCandidate(candidateData);
        await db.candidates.put(candidateData);
        
        // Fetch job details
        if (candidateData.jobId) {
          let jobResponse = await fetch(`/api/jobs/${candidateData.jobId}`);
          if (!jobResponse.ok && isMSWReady) {
            await new Promise(r => setTimeout(r, 300));
            jobResponse = await fetch(`/api/jobs/${candidateData.jobId}`);
          }
          if (jobResponse.ok) {
            const jobData = await jobResponse.json();
            setJob(jobData);
          }
        }
        return;
      }
    } catch (error) {
      console.log('API fetch failed, trying local database');
    }

    // Fallback to local database
    try {
      const localCandidate = await db.candidates.get(candidateId);
      if (localCandidate) {
        setCandidate(localCandidate);
        
        // Fetch job from local database
        if (localCandidate.jobId) {
          const localJob = await db.jobs.get(localCandidate.jobId);
          setJob(localJob);
        }
      } else {
        toast.error('Candidate not found');
      }
    } catch (error) {
      console.error('Error fetching candidate:', error);
      toast.error('Failed to load candidate');
    } finally {
      setLoading(false);
    }
  };

  const fetchTimeline = async () => {
    try {
      let response = await fetch(`/api/candidates/${candidateId}/timeline`);
      if (!response.ok && isMSWReady) {
        await new Promise(r => setTimeout(r, 300));
        response = await fetch(`/api/candidates/${candidateId}/timeline`);
      }
      if (response.ok) {
        const timelineData = await response.json();
        setTimeline(timelineData);
      }
    } catch (error) {
      console.error('Error fetching timeline:', error);
      // Fallback to local database
      const localTimeline = await db.timeline
        .where('candidateId')
        .equals(candidateId)
        .sortBy('createdAt');
      setTimeline(localTimeline.reverse());
    }
  };

  const handleStageChange = async (newStage) => {
    try {
      const response = await fetch(`/api/candidates/${candidateId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ stage: newStage }),
      });

      if (!response.ok) {
        if (response.status === 404) {
          // Server mock doesn't know this candidate (different seed). Update locally instead.
          const updatedCandidate = { ...candidate, stage: newStage, updatedAt: new Date() };
          await db.candidates.put(updatedCandidate);
          setCandidate(updatedCandidate);
          toast.success('Candidate stage updated (local)');
          // Add local timeline entry
          const timelineEntry = {
            id: Date.now().toString(),
            candidateId,
            stage: newStage,
            note: `Stage changed to ${CANDIDATE_STAGE_LABELS[newStage]}`,
            createdAt: new Date(),
            userId: 'hr-user-1'
          };
          await db.timeline.add(timelineEntry);
          setTimeline(prev => [timelineEntry, ...prev]);
          return;
        }
        throw new Error('Failed to update candidate stage');
      }

      const updatedCandidate = await response.json();
      
      // Update local database
      await db.candidates.put(updatedCandidate);
      
      setCandidate(updatedCandidate);
      toast.success('Candidate stage updated');
      
      // Add timeline entry
      const timelineEntry = {
        id: Date.now().toString(),
        candidateId,
        stage: newStage,
        note: `Stage changed to ${CANDIDATE_STAGE_LABELS[newStage]}`,
        createdAt: new Date(),
        userId: 'hr-user-1'
      };
      
      await db.timeline.add(timelineEntry);
      setTimeline(prev => [timelineEntry, ...prev]);
    } catch (error) {
      console.error('Error updating candidate stage:', error);
      toast.error('Failed to update candidate stage');
    }
  };

  const handleAddNote = async (note) => {
    try {
      const timelineEntry = {
        id: Date.now().toString(),
        candidateId,
        stage: candidate.stage,
        note,
        createdAt: new Date(),
        userId: 'hr-user-1'
      };
      
      await db.timeline.add(timelineEntry);
      setTimeline(prev => [timelineEntry, ...prev]);
      toast.success('Note added successfully');
    } catch (error) {
      console.error('Error adding note:', error);
      toast.error('Failed to add note');
    }
  };

  const handleQuickAddNote = async () => {
    if (!quickNote || quickNote.trim().length < 2) {
      toast.error('Note must be at least 2 characters');
      return;
    }
    try {
      setIsAddingQuickNote(true);
      await handleAddNote(quickNote.trim());
      setQuickNote('');
    } finally {
      setIsAddingQuickNote(false);
    }
  };

  const handleTakeAssessment = async () => {
    const targetJobId = candidate.jobId || (job && job.id);
    if (!targetJobId) {
      toast.error('No job associated with this candidate');
      return;
    }
    try {
      // Ensure an assessment exists locally for this job
      const existing = await db.assessments.get(targetJobId);
      if (!existing) {
        const newAssessment = {
          jobId: targetJobId,
          sections: [
            {
              id: Date.now().toString(),
              title: 'Quick Assessment',
              questions: [
                {
                  id: `q-${Date.now()}-1`,
                  type: 'short_text',
                  question: 'Tell us briefly about yourself',
                  required: true,
                  placeholder: 'Your introduction',
                  maxLength: 200
                },
                {
                  id: `q-${Date.now()}-2`,
                  type: 'single_choice',
                  question: 'Are you available to join within 30 days?',
                  required: true,
                  options: ['Yes', 'No']
                },
                {
                  id: `q-${Date.now()}-3`,
                  type: 'numeric',
                  question: 'How many years of relevant experience do you have?',
                  required: false,
                  min: 0,
                  max: 50
                }
              ]
            }
          ],
          createdAt: new Date(),
          updatedAt: new Date()
        };
        await db.assessments.put(newAssessment);
      }
      navigate(`/assessments/${targetJobId}/form`);
    } catch (err) {
      console.error('Error ensuring assessment:', err);
      toast.error('Could not prepare assessment');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading candidate...</span>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Candidate Not Found</h2>
        <p className="text-gray-600 mb-6">The candidate you're looking for doesn't exist or has been removed.</p>
        <Link 
          to="/candidates" 
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Candidates
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            to="/candidates"
            className="text-gray-600 hover:text-gray-900 transition-colors duration-200"
          >
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{candidate.name}</h1>
            <p className="text-sm text-gray-600">
              Applied {new Date(candidate.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Candidate Info */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <Mail className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-medium text-gray-900">{candidate.email}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <Calendar className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">Applied Date</p>
                  <p className="font-medium text-gray-900">
                    {new Date(candidate.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              {job && (
                <div className="flex items-center space-x-3">
                  <User className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Applied for</p>
                    <Link
                      to={`/jobs/${job.id}`}
                      className="font-medium text-blue-600 hover:text-blue-800 transition-colors duration-200"
                    >
                      {job.title}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Activity Timeline</h2>
            <Timeline timeline={timeline} />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Current Stage */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Stage</h3>
            <div className="space-y-4">
              <div className="text-center">
                <span
                  className="inline-flex items-center px-4 py-2 rounded-full text-lg font-medium"
                  style={{
                    backgroundColor: CANDIDATE_STAGE_COLORS[candidate.stage] + '20',
                    color: CANDIDATE_STAGE_COLORS[candidate.stage]
                  }}
                >
                  {CANDIDATE_STAGE_LABELS[candidate.stage]}
                </span>
              </div>
              
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Move to Stage
                </label>
                <select
                  value={candidate.stage}
                  onChange={(e) => handleStageChange(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  {Object.entries(CANDIDATE_STAGE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Add a note</label>
                <textarea
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  rows={3}
                  placeholder="Type a note about this candidate (min 2 characters)"
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                <div className="flex justify-end mt-2">
                  <button
                    onClick={handleQuickAddNote}
                    disabled={isAddingQuickNote || (quickNote.trim().length < 2)}
                    className={`inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200 ${isAddingQuickNote || (quickNote.trim().length < 2) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    {isAddingQuickNote ? 'Adding...' : 'Add Note'}
                  </button>
                </div>
              </div>
              {(candidate.jobId || (job && job.id)) && (
                <button
                  onClick={handleTakeAssessment}
                  className="w-full inline-flex items-center justify-start px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
                >
                  <User className="w-4 h-4 mr-2" />
                  Take Assessment
                </button>
              )}
            </div>
          </div>

          {/* Job Details */}
          {job && (
            <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Job Details</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Position</p>
                  <Link
                    to={`/jobs/${job.id}`}
                    className="font-medium text-blue-600 hover:text-blue-800 transition-colors duration-200"
                  >
                    {job.title}
                  </Link>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      job.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600">Tags</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {job.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Note Modal */}
      {showNoteModal && (
        <NoteModal
          onSave={handleAddNote}
          onClose={() => setShowNoteModal(false)}
        />
      )}
    </div>
  );
};

export default CandidateProfile;

