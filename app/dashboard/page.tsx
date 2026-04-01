'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';

interface Feedback {
  _id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  submitterName?: string;
  submitterEmail?: string;
  ai_sentiment?: string;
  ai_priority?: number;
  ai_summary?: string;
  ai_tags?: string[];
  createdAt: string;
}

export default function Dashboard() {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', category: '' });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [token, setToken] = useState('');

  useEffect(() => {
    const storedToken = localStorage.getItem('adminToken');
    if (storedToken) {
      setToken(storedToken);
      setIsLoggedIn(true);
      fetchFeedback(storedToken);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchFeedback = async (authToken: string) => {
    try {
      const params = new URLSearchParams();
      if (filter.status) params.append('status', filter.status);
      if (filter.category) params.append('category', filter.category);

      const response = await axios.get(`http://localhost:4000/api/feedback?${params}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });

      if (response.data.success) {
        setFeedback(response.data.data.feedback);
      }
    } catch (error: any) {
      if (error.response?.status === 401) {
        logout();
      } else {
        toast.error('Failed to fetch feedback');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:4000/api/auth/login', loginData);
      if (response.data.success) {
        const authToken = response.data.data.token;
        setToken(authToken);
        setIsLoggedIn(true);
        localStorage.setItem('adminToken', authToken);
        fetchFeedback(authToken);
        toast.success('Logged in successfully');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Login failed');
    }
  };

  const logout = () => {
    setToken('');
    setIsLoggedIn(false);
    setFeedback([]);
    localStorage.removeItem('adminToken');
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await axios.patch(`http://localhost:4000/api/feedback/${id}`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Status updated');
      fetchFeedback(token);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const getSentimentBadge = (sentiment?: string) => {
    const colors = {
      Positive: 'bg-green-100 text-green-800',
      Neutral: 'bg-yellow-100 text-yellow-800',
      Negative: 'bg-red-100 text-red-800'
    };
    return sentiment ? (
      <span className={`px-2 py-1 text-xs rounded-full ${colors[sentiment as keyof typeof colors] || 'bg-gray-100 text-gray-800'}`}>
        {sentiment}
      </span>
    ) : null;
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Admin Login</h1>
          </div>
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <input
                type="email"
                placeholder="Email"
                value={loginData.email}
                onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                required
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="Password"
                value={loginData.password}
                onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700"
            >
              Login
            </button>
          </form>
        </div>
        <Toaster />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <button
            onClick={logout}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        <div className="mb-6 flex gap-4">
          <select
            value={filter.status}
            onChange={(e) => setFilter({...filter, status: e.target.value})}
            className="px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="">All Status</option>
            <option value="New">New</option>
            <option value="In Review">In Review</option>
            <option value="Resolved">Resolved</option>
          </select>
          <select
            value={filter.category}
            onChange={(e) => setFilter({...filter, category: e.target.value})}
            className="px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="">All Categories</option>
            <option value="Bug">Bug</option>
            <option value="Feature Request">Feature Request</option>
            <option value="Improvement">Improvement</option>
            <option value="Other">Other</option>
          </select>
          <button
            onClick={() => fetchFeedback(token)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center">Loading...</div>
        ) : (
          <div className="grid gap-6">
            {feedback.map((item) => (
              <div key={item._id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">{item.title}</h3>
                    <p className="text-sm text-gray-600">{item.category} • {new Date(item.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getSentimentBadge(item.ai_sentiment)}
                    <select
                      value={item.status}
                      onChange={(e) => updateStatus(item._id, e.target.value)}
                      className="px-2 py-1 border border-gray-300 rounded text-sm"
                    >
                      <option value="New">New</option>
                      <option value="In Review">In Review</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>
                <p className="text-gray-700 mb-2">{item.description}</p>
                {item.ai_summary && (
                  <p className="text-sm text-gray-600 mb-2"><strong>AI Summary:</strong> {item.ai_summary}</p>
                )}
                {item.ai_tags && item.ai_tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {item.ai_tags.map((tag, index) => (
                      <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-sm text-gray-500">
                  {item.submitterName && <span>By: {item.submitterName}</span>}
                  {item.submitterEmail && <span> • {item.submitterEmail}</span>}
                  {item.ai_priority && <span> • Priority: {item.ai_priority}/10</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <Toaster />
    </div>
  );
}