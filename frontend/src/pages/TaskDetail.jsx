import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import StatusBadge from '../components/StatusBadge';
import LogTimeline from '../components/LogTimeline';

export default function TaskDetail() {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadTask = async () => {
    try {
      const { data } = await api.get(`/tasks/${id}`);
      setTask(data);
    } catch (error) {
      toast.error('Failed to load task');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTask(); }, [id]);

  useEffect(() => {
    if (!task || !['pending', 'running'].includes(task.status)) return undefined;

    const token = localStorage.getItem('token');
    const sseUrl = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1'}/tasks/${id}/stream?token=${token}`;
    const source = new EventSource(sseUrl);

    source.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === 'status') {
        setTask((prev) => ({ ...prev, status: payload.status }));
      }
      if (payload.type === 'log') {
        setTask((prev) => ({ ...prev, logs: [...(prev.logs || []), payload.log] }));
      }
    };

    source.onerror = () => {
      source.close();
    };

    const timer = setInterval(loadTask, 3000);

    return () => {
      source.close();
      clearInterval(timer);
    };
  }, [task?.status, id]);

  if (loading) return <div className="spinner" />;
  if (!task) return <div>Task not found</div>;

  return (
    <div className="card p-6">
      <Link to="/dashboard">Back</Link>
      <h1>{task.title}</h1>
      <StatusBadge status={task.status} />
      <p>Operation: {task.operation}</p>
      <p>Worker: {task.workerPid || 'N/A'}</p>
      <p>Processing Time: {task.processingTimeMs ?? 'N/A'} ms</p>
      <h3>Input</h3>
      <pre>{task.input}</pre>
      <h3>Result</h3>
      <pre>{typeof task.result === 'object' ? JSON.stringify(task.result, null, 2) : task.result}</pre>
      <LogTimeline logs={task.logs || []} />
    </div>
  );
}
