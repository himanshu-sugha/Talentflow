import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, User, Mail, Calendar, Eye, Grid, List as ListIcon } from 'lucide-react';
import { FixedSizeList as List } from 'react-window';
import toast from 'react-hot-toast';
import { useDatabase } from '../contexts/DatabaseContext';
import { useMSW } from '../contexts/MSWContext';
import { CANDIDATE_STAGE_LABELS, CANDIDATE_STAGE_COLORS } from '../types';
import KanbanBoard from '../components/KanbanBoard';

const CandidatesList = () => {
  const { db, isReady } = useDatabase();
  const { isReady: isMSWReady } = useMSW();
  const [searchParams, setSearchParams] = useSearchParams();
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [stageFilter, setStageFilter] = useState(searchParams.get('stage') || '');
  const [jobFilter, setJobFilter] = useState(searchParams.get('jobId') || '');
  const [jobs, setJobs] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'kanban'
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const pageSize = 50;

  const fetchCandidates = async () => {
    if (!isReady || !isMSWReady) return;

    try {
      setLoading(true);
      const params = new URLSearchParams({
        search: debouncedSearch,
        stage: stageFilter,
        page: currentPage,
        pageSize
      });
      
      if (jobFilter) {
        params.append('jobId', jobFilter);
      }

      let response = await fetch(`/api/candidates?${params}`);
      // If the worker wasn't ready in time, retry once shortly after
      if (!response.ok && isMSWReady) {
        await new Promise(r => setTimeout(r, 300));
        response = await fetch(`/api/candidates?${params}`);
      }
      
      if (!response.ok) {
        throw new Error('Failed to fetch candidates');
      }

      const data = await response.json();
      setCandidates(data.data);
      setTotalPages(data.pagination.totalPages);

      // Update local database
      await db.candidates.clear();
      await db.candidates.bulkPut(data.data);
    } catch (error) {
      console.error('Error fetching candidates:', error);
      
      // Fallback to local data
      const localCandidates = await db.candidates.toArray();
      setCandidates(localCandidates);
      if (!localCandidates || localCandidates.length === 0) {
        toast.error('Failed to load candidates');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchJobs = async () => {
    try {
      const response = await fetch('/api/jobs?pageSize=100');
      if (response.ok) {
        const data = await response.json();
        setJobs(data.data);
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      const localJobs = await db.jobs.toArray();
      setJobs(localJobs);
    }
  };

  useEffect(() => {
    if (!isReady || !isMSWReady) return;
    fetchCandidates();
    fetchJobs();
  }, [isReady, isMSWReady, debouncedSearch, stageFilter, jobFilter, currentPage]);

  // Debounce search input for smoother filtering
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (stageFilter) params.set('stage', stageFilter);
    if (jobFilter) params.set('jobId', jobFilter);
    setSearchParams(params);
  }, [debouncedSearch, stageFilter, jobFilter, setSearchParams]);

  const filteredCandidates = useMemo(() => {
    let filtered = candidates;

    if (debouncedSearch) {
      filtered = filtered.filter(candidate =>
        (candidate.name || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (candidate.email || '').toLowerCase().includes(debouncedSearch.toLowerCase())
      );
    }

    if (stageFilter) {
      filtered = filtered.filter(candidate => candidate.stage === stageFilter);
    }

    if (jobFilter) {
      filtered = filtered.filter(candidate => candidate.jobId === jobFilter);
    }

    return filtered;
  }, [candidates, search, stageFilter, jobFilter]);

  const handleStageChange = async (candidateId, newStage) => {
    try {
      const response = await fetch(`/api/candidates/${candidateId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ stage: newStage }),
      });

      if (!response.ok) {
        throw new Error('Failed to update candidate stage');
      }

      const updatedCandidate = await response.json();
      
      // Update local database
      await db.candidates.put(updatedCandidate);
      
      // Update local state
      setCandidates(prev => 
        prev.map(candidate => 
          candidate.id === candidateId 
            ? updatedCandidate 
            : candidate
        )
      );
      
      toast.success('Candidate stage updated');
    } catch (error) {
      console.error('Error updating candidate stage:', error);
      toast.error('Failed to update candidate stage');
    }
  };

  const CandidateRow = ({ index, style }) => {
    const candidate = filteredCandidates[index];
    if (!candidate) return null;

    const job = jobs.find(j => j.id === candidate.jobId);

    return (
      <div style={style} className="px-4 py-3">
        <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-all duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{candidate.name}</h3>
                <div className="flex items-center space-x-6 text-sm text-gray-600 mt-1">
                  <div className="flex items-center space-x-1">
                    <Mail className="w-4 h-4" />
                    <span>{candidate.email}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(candidate.createdAt).toLocaleDateString()}</span>
                  </div>
                  {job && (
                    <div className="text-blue-600 font-medium">
                      {job.title}
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <span
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: CANDIDATE_STAGE_COLORS[candidate.stage] + '20',
                  color: CANDIDATE_STAGE_COLORS[candidate.stage]
                }}
              >
                {CANDIDATE_STAGE_LABELS[candidate.stage]}
              </span>
              
              <Link
                to={`/candidates/${candidate.id}`}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
              >
                <Eye className="w-4 h-4 mr-1" />
                View
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading && candidates.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading candidates...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Candidates</h1>
          <p className="mt-2 text-lg text-gray-600">
            Manage candidate applications and track their progress
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-2">
          <button
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200 ${
              viewMode === 'list' 
                ? 'border border-transparent text-white bg-blue-600 hover:bg-blue-700' 
                : 'border border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
            }`}
          >
            <ListIcon className="w-4 h-4 mr-2" />
            List View
          </button>
          <button
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200 ${
              viewMode === 'kanban' 
                ? 'border border-transparent text-white bg-blue-600 hover:bg-blue-700' 
                : 'border border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
            }`}
          >
            <Grid className="w-4 h-4 mr-2" />
            Kanban View
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search candidates by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base"
              />
            </div>
          </div>
          <div className="lg:w-48">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="block w-full px-3 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">All Stages</option>
              {Object.entries(CANDIDATE_STAGE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="lg:w-48">
            <select
              value={jobFilter}
              onChange={(e) => setJobFilter(e.target.value)}
              className="block w-full px-3 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">All Jobs</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>{job.title}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'list' ? (
        <div className="bg-white shadow-md rounded-lg border border-gray-200">
          {filteredCandidates.length > 0 ? (
            <List
              height={600}
              itemCount={filteredCandidates.length}
              itemSize={100}
              className="candidates-list"
            >
              {CandidateRow}
            </List>
          ) : (
            <div className="text-center py-12">
              <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No candidates found</h3>
              <p className="text-gray-600">
                {search || stageFilter || jobFilter
                  ? 'Try adjusting your filters'
                  : 'No candidates have applied yet'
                }
              </p>
            </div>
          )}
        </div>
      ) : (
        <KanbanBoard
          candidates={filteredCandidates}
          onStageChange={handleStageChange}
        />
      )}

      {/* Pagination for list view */}
      {viewMode === 'list' && totalPages > 1 && (
        <div className="flex justify-center">
          <div className="flex space-x-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              Previous
            </button>
            <span className="flex items-center px-4 py-2 text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidatesList;