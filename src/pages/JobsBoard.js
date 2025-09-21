import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, Archive, ArchiveRestore, MoreVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import toast from 'react-hot-toast';
import { useDatabase } from '../contexts/DatabaseContext';
import { JOB_STATUS, JOB_STATUS_LABELS } from '../types';
import JobModal from '../components/JobModal';
import Pagination from '../components/Pagination';

const JobsBoard = () => {
  const { db, isReady } = useDatabase();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [sortBy, setSortBy] = useState('order');

  const pageSize = 20;

  const fetchJobs = async () => {
    if (!isReady) return;

    try {
      setLoading(true);
      const response = await fetch(
        `/api/jobs?search=${encodeURIComponent(search)}&status=${statusFilter}&page=${currentPage}&pageSize=${pageSize}&sort=${sortBy}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch jobs');
      }

      const data = await response.json();
      setJobs(data.data);
      setTotalPages(data.pagination.totalPages);

      // Update local database
      await db.jobs.clear();
      await db.jobs.bulkPut(data.data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      toast.error('Failed to load jobs');
      
      // Fallback to local data
      const localJobs = await db.jobs.toArray();
      setJobs(localJobs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [isReady, search, statusFilter, currentPage, sortBy]);

  const handleCreateJob = async (jobData) => {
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
      
      // Update local database
      await db.jobs.add(newJob);
      
      toast.success('Job created successfully');
      setShowModal(false);
      fetchJobs();
    } catch (error) {
      console.error('Error creating job:', error);
      toast.error('Failed to create job');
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
    try {
      const response = await fetch(`/api/jobs/${jobId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: archive ? JOB_STATUS.ARCHIVED : JOB_STATUS.ACTIVE }),
      });

      if (!response.ok) {
        throw new Error('Failed to update job status');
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
        <div className="loading"></div>
        <span className="ml-2 text-gray-600">Loading jobs...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs Board</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage your job postings and track applications
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="mt-4 sm:mt-0 btn btn-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Job
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search jobs by title or tags..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
          <div className="sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="select"
            >
              <option value="">All Status</option>
              <option value={JOB_STATUS.ACTIVE}>Active</option>
              <option value={JOB_STATUS.ARCHIVED}>Archived</option>
            </select>
          </div>
          <div className="sm:w-48">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="select"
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
                      className={`card p-6 transition-all ${
                        snapshot.isDragging ? 'dragging' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <h3 className="text-lg font-semibold text-gray-900">
                              <Link
                                to={`/jobs/${job.id}`}
                                className="hover:text-blue-600 transition-colors"
                              >
                                {job.title}
                              </Link>
                            </h3>
                            <span
                              className={`badge ${
                                job.status === JOB_STATUS.ACTIVE
                                  ? 'badge-success'
                                  : 'badge-gray'
                              }`}
                            >
                              {JOB_STATUS_LABELS[job.status]}
                            </span>
                          </div>
                          
                          <div className="mt-2 flex flex-wrap gap-2">
                            {job.tags.map((tag, tagIndex) => (
                              <span
                                key={tagIndex}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          
                          <div className="mt-3 text-sm text-gray-600">
                            <p>Created: {new Date(job.createdAt).toLocaleDateString()}</p>
                            <p>Updated: {new Date(job.updatedAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleArchiveJob(job.id, job.status !== JOB_STATUS.ARCHIVED)}
                            className={`btn btn-sm ${
                              job.status === JOB_STATUS.ARCHIVED
                                ? 'btn-outline'
                                : 'btn-secondary'
                            }`}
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
                            className="btn btn-sm btn-outline"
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

