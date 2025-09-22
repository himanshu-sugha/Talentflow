import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Archive, ArchiveRestore, Users, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { useDatabase } from '../contexts/DatabaseContext';
import { JOB_STATUS, JOB_STATUS_LABELS } from '../types';
import JobModal from '../components/JobModal';

const JobDetail = () => {
  const { jobId } = useParams();
  const { db, isReady } = useDatabase();
  const [job, setJob] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (!isReady) return;
    fetchJob();
    fetchCandidates();
  }, [isReady, jobId]);

  const fetchJob = async () => {
    try {
      setLoading(true);
      
      // Try to fetch from API first
      const response = await fetch(`/api/jobs/${jobId}`);
      if (response.ok) {
        const jobData = await response.json();
        setJob(jobData);
        await db.jobs.put(jobData);
        return;
      }
    } catch (error) {
      console.log('API fetch failed, trying local database');
    }

    // Fallback to local database
    try {
      const localJob = await db.jobs.get(jobId);
      if (localJob) {
        setJob(localJob);
      } else {
        toast.error('Job not found');
      }
    } catch (error) {
      console.error('Error fetching job:', error);
      toast.error('Failed to load job');
    } finally {
      setLoading(false);
    }
  };

  const fetchCandidates = async () => {
    try {
      const response = await fetch(`/api/candidates?jobId=${jobId}&pageSize=100`);
      if (response.ok) {
        const data = await response.json();
        setCandidates(data.data);
      }
    } catch (error) {
      console.error('Error fetching candidates:', error);
      // Fallback to local database
      const localCandidates = await db.candidates.where('jobId').equals(jobId).toArray();
      setCandidates(localCandidates);
    }
  };

  const handleUpdateJob = async (jobId, jobData) => {
    try {
      const response = await fetch(`/api/jobs/${jobId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(jobData),
      });

      if (!response.ok) {
        throw new Error('Failed to update job');
      }

      const updatedJob = await response.json();
      
      // Update local database
      await db.jobs.put(updatedJob);
      
      setJob(updatedJob);
      toast.success('Job updated successfully');
      setShowModal(false);
    } catch (error) {
      console.error('Error updating job:', error);
      toast.error('Failed to update job');
    }
  };

  const handleArchiveJob = async () => {
    const newStatus = job.status === JOB_STATUS.ARCHIVED ? JOB_STATUS.ACTIVE : JOB_STATUS.ARCHIVED;
    
    try {
      const response = await fetch(`/api/jobs/${jobId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update job status');
      }

      const updatedJob = await response.json();
      
      // Update local database
      await db.jobs.put(updatedJob);
      
      setJob(updatedJob);
      toast.success(newStatus === JOB_STATUS.ARCHIVED ? 'Job archived' : 'Job unarchived');
    } catch (error) {
      console.error('Error updating job status:', error);
      toast.error('Failed to update job status');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading job...</span>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Job Not Found</h2>
        <p className="text-gray-600 mb-6">The job you're looking for doesn't exist or has been removed.</p>
        <Link 
          to="/jobs" 
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Jobs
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
            to="/jobs"
            className="text-gray-600 hover:text-gray-900 transition-colors duration-200"
          >
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
            <p className="text-sm text-gray-600">
              Created {new Date(job.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </button>
          <button
            onClick={handleArchiveJob}
            className={`inline-flex items-center px-3 py-2 text-sm leading-4 font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors duration-200 ${
              job.status === JOB_STATUS.ARCHIVED 
                ? 'border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 focus:ring-blue-500' 
                : 'border border-orange-300 text-orange-700 bg-orange-50 hover:bg-orange-100 focus:ring-orange-500'
            }`}
          >
            {job.status === JOB_STATUS.ARCHIVED ? (
              <ArchiveRestore className="w-4 h-4 mr-2" />
            ) : (
              <Archive className="w-4 h-4 mr-2" />
            )}
            {job.status === JOB_STATUS.ARCHIVED ? 'Unarchive' : 'Archive'}
          </button>
        </div>
      </div>

      {/* Job Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Job Details</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Status</label>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    job.status === JOB_STATUS.ACTIVE
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {JOB_STATUS_LABELS[job.status]}
                </span>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">URL Slug</label>
                <p className="text-sm text-gray-900 font-mono bg-gray-100 px-2 py-1 rounded">
                  /jobs/{job.slug}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Tags</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {job.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Updated</label>
                <p className="text-sm text-gray-900">
                  {new Date(job.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Candidates */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Candidates</h2>
              <Link
                to={`/candidates?jobId=${jobId}`}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                <Users className="w-4 h-4 mr-2" />
                View All
              </Link>
            </div>
            
            {candidates.length > 0 ? (
              <div className="space-y-3">
                {candidates.slice(0, 5).map((candidate) => (
                  <div
                    key={candidate.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{candidate.name}</p>
                      <p className="text-sm text-gray-600">{candidate.email}</p>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {candidate.stage}
                    </span>
                  </div>
                ))}
                {candidates.length > 5 && (
                  <p className="text-sm text-gray-600 text-center">
                    And {candidates.length - 5} more candidates...
                  </p>
                )}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-4">No candidates yet</p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <Link
                to={`/candidates?jobId=${jobId}`}
                className="w-full inline-flex items-center justify-start px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                <Users className="w-4 h-4 mr-2" />
                View Candidates
              </Link>
              <Link
                to={`/assessments/${jobId}`}
                className="w-full inline-flex items-center justify-start px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                <FileText className="w-4 h-4 mr-2" />
                Manage Assessment
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Total Candidates</span>
                <span className="font-medium">{candidates.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Applied</span>
                <span className="font-medium">
                  {candidates.filter(c => c.stage === 'applied').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">In Progress</span>
                <span className="font-medium">
                  {candidates.filter(c => !['hired', 'rejected'].includes(c.stage)).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Hired</span>
                <span className="font-medium">
                  {candidates.filter(c => c.stage === 'hired').length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Job Modal */}
      {showModal && (
        <JobModal
          job={job}
          onSave={handleUpdateJob}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

export default JobDetail;