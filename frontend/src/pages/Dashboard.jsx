import React, { useState, useEffect } from 'react';
import TaskCard from '../components/TaskCard';
import StatusBadge from '../components/StatusBadge';
import api from '../utils/api';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    running: 0,
    success: 0,
    failed: 0
  });
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, [page]);

  const fetchTasks = async () => {
    try {
      const response = await api.get(`/tasks?page=${page}&limit=20`);
      const newTasks = response.data.tasks || response.data;
      
      setTasks(prev => page === 1 ? newTasks : [...prev, ...newTasks]);
      setHasMore(newTasks.length === 20);
      
      // Compute stats
      const computedStats = newTasks.reduce((acc, task) => {
        acc.total += 1;
        acc[task.status] += 1;
        return acc;
      }, { total: 0, pending: 0, running: 0, success: 0, failed: 0 });
      setStats(computedStats);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="spinner w-12 h-12 border-slate-400 border-t-accent"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
        <div className="stat-card">
          <StatusBadge status="total" />
          <div className="stat-number">{stats.total}</div>
          <div className="text-muted text-sm">Total Tasks</div>
        </div>
        <div className="stat-card">
          <StatusBadge status="pending" />
          <div className="stat-number">{stats.pending}</div>
          <div className="text-muted text-sm">Pending</div>
        </div>
        <div className="stat-card">
          <StatusBadge status="running" />
          <div className="stat-number">{stats.running}</div>
          <div className="text-muted text-sm">Running</div>
        </div>
        <div className="stat-card">
          <StatusBadge status="success" />
          <div className="stat-number">{stats.success}</div>
          <div className="text-muted text-sm">Success</div>
        </div>
        <div className="stat-card">
          <StatusBadge status="failed" />
          <div className="stat-number">{stats.failed}</div>
          <div className="text-muted text-sm">Failed</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {tasks.map(task => (
          <TaskCard key={task._id} task={task} />
        ))}
      </div>

      {hasMore && (
        <div className="text-center mt-8">
          <button 
            onClick={() => setPage(p => p + 1)}
            className="btn btn-secondary"
            disabled={loading}
          >
            Load More Tasks
          </button>
        </div>
      )}

      {tasks.length === 0 && (
        <div className="text-center py-20">
          <div className="w-32 h-32 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">🚀</span>
          </div>
          <h2 className="text-2xl font-bold mb-2">No tasks yet</h2>
          <p className="text-muted mb-6">Get started by creating your first AI task</p>
          <a href="/tasks/new" className="btn btn-primary">Create Task</a>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

