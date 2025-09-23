import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Archive, ArchiveRestore, MoreVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import toast from 'react-hot-toast';
import { useDatabase } from '../contexts/DatabaseContext';
import { useMSW } from '../contexts/MSWContext';
import { JOB_STATUS, JOB_STATUS_LABELS } from '../types';
import JobModal from '../components/JobModal';
import Pagination from '../components/Pagination';

const JobsBoard = () => {
  const { db, isReady } = useDatabase();
  const { isReady: isMSWReady } = useMSW();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverSynced, setServerSynced] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [sortBy, setSortBy] = useState('order');
  const [creating, setCreating] = useState(false);

  const pageSize = 10;

  const fetchJobs = async () => {
    if (!isReady || !isMSWReady) return;

    try {
      setLoading(true);
      setServerSynced(false);
      let response = await fetch(
        `/api/jobs?search=${encodeURIComponent(search)}&status=${statusFilter}&tag=${encodeURIComponent(tagFilter)}&page=${currentPage}&pageSize=${pageSize}&sort=${sortBy}`
      );
      if (!response.ok && isMSWReady) {
        await new Promise(r => setTimeout(r, 300));
        response = await fetch(
          `/api/jobs?search=${encodeURIComponent(search)}&status=${statusFilter}&tag=${encodeURIComponent(tagFilter)}&page=${currentPage}&pageSize=${pageSize}&sort=${sortBy}`
        );
      }
      
      if (!response.ok) {
        throw new Error('Failed to fetch jobs');
      }

      const data = await response.json();
      setJobs(data.data);
      setTotalPages(data.pagination.totalPages);
      setServerSynced(true);

      // Update local database
      await db.jobs.clear();
      await db.jobs.bulkPut(data.data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      
      // Fallback to local data
      const localJobs = await db.jobs.toArray();
      setJobs(localJobs);
      if (!localJobs || localJobs.length === 0) {
        toast.error('Failed to load jobs');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [isReady, isMSWReady, search, statusFilter, tagFilter, currentPage, sortBy]);

  const handleCreateJob = async (jobData) => {
    if (creating) return;
    setCreating(true);
    try {
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(jobData),
      });

      if (!response.ok) {
        throw new Error('Failed to create job');
      }

      const newJob = await response.json();
      
      toast.success('Job created successfully');
      setShowModal(false);
      // Refresh list (server returns newest at top via order=0)
      await fetchJobs();
    } catch (error) {
      console.error('Error creating job:', error);
      toast.error('Failed to create job');
    } finally {
      setCreating(false);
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
      
      toast.success('Job updated successfully');
      setShowModal(false);
      setEditingJob(null);
      fetchJobs();
    } catch (error) {
      console.error('Error updating job:', error);
      toast.error('Failed to update job');
    }
  };

  const handleArchiveJob = async (jobId, archive = true) => {
    if (!serverSynced) {
      toast.error('Syncing data, please try again.');
      return;
    }
    try {
      const response = await fetch(`/api/jobs/${jobId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: archive ? JOB_STATUS.ARCHIVED : JOB_STATUS.ACTIVE }),
      });

      if (!response.ok) {
        if (response.status === 404) {
          await fetchJobs();
          toast.error('Data refreshed. Please try again.');
          return;
        }
        const errorText = await response.text().catch(() => '');
        throw new Error(`Failed to update job status${errorText ? `: ${errorText}` : ''}`);
      }

      const updatedJob = await response.json();
      
      // Update local database
      await db.jobs.put(updatedJob);
      
      toast.success(archive ? 'Job archived' : 'Job unarchived');
      fetchJobs();
    } catch (error) {
      console.error('Error updating job status:', error);
      toast.error('Failed to update job status');
    }
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const { source, destination } = result;
    // No-op if position didn't change
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }
    const jobId = result.draggableId;
    const fromOrder = source.index;
    const toOrder = destination.index;

    // Optimistic update
    const newJobs = Array.from(jobs);
    const [reorderedJob] = newJobs.splice(source.index, 1);
    newJobs.splice(destination.index, 0, reorderedJob);
    setJobs(newJobs);

    try {
      const response = await fetch(`/api/jobs/${jobId}/reorder`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fromOrder, toOrder }),
      });

      if (!response.ok) {
        throw new Error('Failed to reorder jobs');
      }

      toast.success('Jobs reordered successfully');
      fetchJobs(); // Refresh to get correct order
    } catch (error) {
      console.error('Error reordering jobs:', error);
      toast.error('Failed to reorder jobs');
      fetchJobs(); // Rollback by refreshing
    }
  };

  const handleEditJob = (job) => {
    setEditingJob(job);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingJob(null);
  };

  if (loading && jobs.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading jobs...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Jobs Board</h1>
          <p className="mt-2 text-lg text-gray-600">
            Manage your job postings and track applications
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="mt-4 sm:mt-0 inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shadow-sm transition-colors duration-200"
        >
          <Plus className="w-5 h-5 mr-2" />
          Create New Job
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search jobs by title or tags..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base"
              />
            </div>
          </div>
          <div className="lg:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full px-3 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">All Status</option>
              <option value={JOB_STATUS.ACTIVE}>Active</option>
              <option value={JOB_STATUS.ARCHIVED}>Archived</option>
            </select>
          </div>
          <div className="lg:w-48">
            <input
              type="text"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              placeholder="Filter by tag"
              className="block w-full px-3 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          <div className="lg:w-48">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="block w-full px-3 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="order">Custom Order</option>
              <option value="title">Title A-Z</option>
              <option value="createdAt">Newest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Jobs List */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="jobs-list">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="space-y-4"
            >
              {jobs.map((job, index) => (
                <Draggable key={job.id} draggableId={job.id} index={index}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      className={`bg-white shadow-md rounded-lg border border-gray-200 p-6 transition-all duration-200 hover:shadow-lg cursor-grab active:cursor-grabbing ${
                        snapshot.isDragging ? 'shadow-2xl transform rotate-3' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-4 mb-3">
                            <h3 className="text-xl font-semibold text-gray-900">
                              <Link
                                to={`/jobs/${job.id}`}
                                className="hover:text-blue-600 transition-colors duration-200"
                              >
                                {job.title}
                              </Link>
                            </h3>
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
                          
                          <div className="flex flex-wrap gap-2 mb-4">
                            {job.tags.map((tag, tagIndex) => (
                              <span
                                key={tagIndex}
                                className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          
                          <div className="flex items-center space-x-6 text-sm text-gray-500">
                            <div className="flex items-center space-x-1">
                              <span className="font-medium">Created:</span>
                              <span>{new Date(job.createdAt).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <span className="font-medium">Updated:</span>
                              <span>{new Date(job.updatedAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleArchiveJob(job.id, job.status !== JOB_STATUS.ARCHIVED)}
                            className={`inline-flex items-center px-3 py-1.5 text-xs font-medium rounded focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors duration-200 ${
                              job.status === JOB_STATUS.ARCHIVED
                                ? 'border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 focus:ring-blue-500'
                                : 'border border-orange-300 text-orange-700 bg-orange-50 hover:bg-orange-100 focus:ring-orange-500'
                            } ${(!serverSynced || loading) ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={!serverSynced || loading}
                            title={job.status === JOB_STATUS.ARCHIVED ? 'Unarchive' : 'Archive'}
                          >
                            {job.status === JOB_STATUS.ARCHIVED ? (
                              <ArchiveRestore className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </button>
                          
                          <button
                            onClick={() => handleEditJob(job)}
                            className={`inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200 ${(!serverSynced || loading) ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={!serverSynced || loading}
                            title="Edit"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {/* Empty State */}
      {jobs.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <Plus className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs found</h3>
          <p className="text-gray-600 mb-6">
            {search || statusFilter ? 'Try adjusting your filters' : 'Get started by creating your first job posting'}
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Job
          </button>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Job Modal */}
      {showModal && (
        <JobModal
          job={editingJob}
          onSave={editingJob ? handleUpdateJob : handleCreateJob}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
};

export default JobsBoard;