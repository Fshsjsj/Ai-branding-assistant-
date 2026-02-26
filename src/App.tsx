/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  UserCircle, 
  PenTool, 
  MessageSquare, 
  BarChart3, 
  Settings, 
  Plus, 
  Send, 
  BookOpen,
  Sparkles,
  ChevronRight,
  Save,
  Loader2,
  Trash2,
  Globe,
  Calendar,
  Layers,
  Target,
  TrendingUp,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { Persona, TrainingContent, ContentDraft, Interaction, Competitor } from './types';
import { brandingService } from './services/geminiService';

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active 
        ? 'bg-zinc-900 text-white shadow-lg' 
        : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium text-sm">{label}</span>
  </button>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [persona, setPersona] = useState<Persona>({
    name: '',
    uvp: '',
    expertise: '',
    strengths: '',
    positioning: '',
    target_audience: '',
    tone_description: '',
    keywords: ''
  });
  const [trainingContent, setTrainingContent] = useState<TrainingContent[]>([]);
  const [drafts, setDrafts] = useState<ContentDraft[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scrapeUrl, setScrapeUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const pRes = await fetch('/api/persona');
      const pData = await pRes.json();
      if (pData.id) setPersona(pData);

      const tRes = await fetch('/api/training');
      setTrainingContent(await tRes.json());

      const dUrl = new URL('/api/drafts', window.location.origin);
      if (searchQuery) dUrl.searchParams.append('search', searchQuery);
      if (filterType) dUrl.searchParams.append('type', filterType);
      const dRes = await fetch(dUrl);
      setDrafts(await dRes.json());

      const iRes = await fetch('/api/interactions');
      setInteractions(await iRes.json());

      const cRes = await fetch('/api/competitors');
      setCompetitors(await cRes.json());

      const aRes = await fetch('/api/analytics');
      setAnalytics(await aRes.json());

      const auRes = await fetch('/api/audit');
      setAuditLogs(await auRes.json());
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, filterType]);

  const exportData = () => {
    window.open('/api/export', '_blank');
  };

  const scrapeToneFromUrl = async () => {
    if (!scrapeUrl) return;
    setLoading(true);
    try {
      const tone = await brandingService.scrapeUrlForTone(scrapeUrl);
      setPersona(prev => ({ ...prev, tone_description: tone || prev.tone_description }));
      alert('Tone analyzed from URL and applied to persona.');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const deleteDraft = async (id: number) => {
    try {
      await fetch(`/api/drafts/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const generateResponse = async (interaction: Interaction) => {
    setLoading(true);
    try {
      const analysis = await brandingService.analyzeSentimentAndDraftResponse(interaction, persona);
      await fetch(`/api/interactions/${interaction.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: analysis.suggestedResponse, status: 'drafted' })
      });
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const analyzeCompetitor = async (name: string) => {
    setLoading(true);
    try {
      const analysis = await brandingService.analyzeCompetitor(name, persona);
      await fetch('/api/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, strategy: analysis })
      });
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const savePersona = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('/api/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(persona)
      });
      alert('Persona saved successfully');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const analyzePersona = async () => {
    setIsAnalyzing(true);
    try {
      const analysis = await brandingService.analyzePersona(persona);
      setPersona(prev => ({
        ...prev,
        uvp: analysis.refinedUVP,
        tone_description: analysis.toneDescription
      }));
      alert('Persona refined using AI insights');
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addTrainingContent = async (content: string, type: string) => {
    try {
      await fetch('/api/training', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, type })
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const generateDraft = async (type: string, context: string) => {
    setLoading(true);
    try {
      const body = await brandingService.generateContent(type, persona, context);
      await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: `New ${type} Draft`, body, type, status: 'draft' })
      });
      fetchData();
      setActiveTab('content');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#F8F9FA] text-zinc-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-200 bg-white p-6 flex flex-col gap-8">
        <div className="flex items-center gap-2 px-2">
          <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
            <Sparkles className="text-white" size={18} />
          </div>
          <h1 className="font-bold text-lg tracking-tight">BrandAI</h1>
        </div>

        <nav className="flex flex-col gap-2 flex-1">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <SidebarItem icon={UserCircle} label="Persona" active={activeTab === 'persona'} onClick={() => setActiveTab('persona')} />
          <SidebarItem icon={BookOpen} label="Training" active={activeTab === 'training'} onClick={() => setActiveTab('training')} />
          <SidebarItem icon={PenTool} label="Content Lab" active={activeTab === 'content'} onClick={() => setActiveTab('content')} />
          <SidebarItem icon={MessageSquare} label="Engagement" active={activeTab === 'engagement'} onClick={() => setActiveTab('engagement')} />
          <SidebarItem icon={BarChart3} label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
        </nav>

        <div className="pt-6 border-t border-zinc-100">
          <SidebarItem icon={Settings} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-10">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-5xl mx-auto space-y-8"
            >
              <header>
                <h2 className="text-3xl font-bold tracking-tight">Welcome back, {persona.name || 'Builder'}</h2>
                <p className="text-zinc-500 mt-1">Here's your personal brand overview.</p>
              </header>

              <div className="grid grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                      <UserCircle size={20} />
                    </div>
                    <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">Active</span>
                  </div>
                  <h3 className="font-semibold text-zinc-900">Persona Strength</h3>
                  <p className="text-2xl font-bold mt-2">{persona.uvp ? '84%' : '0%'}</p>
                  <div className="w-full bg-zinc-100 h-1.5 rounded-full mt-4">
                    <div className={`bg-indigo-600 h-full rounded-full ${persona.uvp ? 'w-[84%]' : 'w-0'}`}></div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                      <PenTool size={20} />
                    </div>
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">Live</span>
                  </div>
                  <h3 className="font-semibold text-zinc-900">Content Output</h3>
                  <p className="text-2xl font-bold mt-2">{analytics?.summary?.drafts || 0} Drafts</p>
                  <p className="text-xs text-zinc-500 mt-1">Across {analytics?.contentTypes?.length || 0} formats</p>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                      <MessageSquare size={20} />
                    </div>
                    <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-1 rounded-full">Active</span>
                  </div>
                  <h3 className="font-semibold text-zinc-900">Engagements</h3>
                  <p className="text-2xl font-bold mt-2">{analytics?.summary?.interactions || 0}</p>
                  <p className="text-xs text-zinc-500 mt-1">Recent interactions</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <section className="space-y-4">
                  <h3 className="font-bold text-lg">Recent Drafts</h3>
                  <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100">
                    {drafts.slice(0, 3).map((draft) => (
                      <div key={draft.id} className="p-4 flex items-center justify-between hover:bg-zinc-50 transition-colors cursor-pointer group">
                        <div>
                          <p className="font-medium text-sm">{draft.title}</p>
                          <p className="text-xs text-zinc-500">{new Date(draft.created_at!).toLocaleDateString()}</p>
                        </div>
                        <ChevronRight size={16} className="text-zinc-300 group-hover:text-zinc-900" />
                      </div>
                    ))}
                    {drafts.length === 0 && <p className="p-8 text-center text-zinc-400 text-sm">No drafts yet.</p>}
                  </div>
                </section>

                <section className="space-y-4">
                  <h3 className="font-bold text-lg">AI Recommendations</h3>
                  <div className="bg-zinc-900 text-white p-6 rounded-2xl space-y-4">
                    <div className="flex gap-3">
                      <Sparkles className="text-indigo-400 shrink-0" size={20} />
                      <p className="text-sm leading-relaxed opacity-90">
                        Based on your recent tone analysis, your "Thought Leadership" posts are performing 40% better than "Updates". Focus on sharing more unique insights.
                      </p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('content')}
                      className="w-full py-2 bg-white text-zinc-900 rounded-xl text-sm font-bold hover:bg-zinc-100 transition-colors"
                    >
                      Generate Insight Post
                    </button>
                  </div>
                </section>
              </div>
            </motion.div>
          )}

          {activeTab === 'persona' && (
            <motion.div
              key="persona"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-3xl mx-auto space-y-8"
            >
              <header className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight">Define Your Persona</h2>
                  <p className="text-zinc-500 mt-1">The foundation of your personal brand.</p>
                </div>
                <button 
                  onClick={analyzePersona}
                  disabled={isAnalyzing}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all"
                >
                  {isAnalyzing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                  AI Refine
                </button>
              </header>

              <form onSubmit={savePersona} className="bg-white p-8 rounded-2xl border border-zinc-200 shadow-sm space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Full Name</label>
                    <input 
                      type="text" 
                      value={persona.name}
                      onChange={e => setPersona({...persona, name: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10" 
                      placeholder="e.g. Jane Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Primary Expertise</label>
                    <input 
                      type="text" 
                      value={persona.expertise}
                      onChange={e => setPersona({...persona, expertise: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10" 
                      placeholder="e.g. AI Product Strategy"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Unique Value Proposition (UVP)</label>
                  <textarea 
                    value={persona.uvp}
                    onChange={e => setPersona({...persona, uvp: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 h-24" 
                    placeholder="What makes you different?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Target Audience</label>
                  <input 
                    type="text" 
                    value={persona.target_audience}
                    onChange={e => setPersona({...persona, target_audience: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10" 
                    placeholder="Who are you speaking to?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Keywords & Core Topics</label>
                  <input 
                    type="text" 
                    value={persona.keywords}
                    onChange={e => setPersona({...persona, keywords: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10" 
                    placeholder="e.g. AI, SaaS, Productivity, Branding"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Tone & Communication Style</label>
                  <div className="flex gap-2">
                    <textarea 
                      value={persona.tone_description}
                      onChange={e => setPersona({...persona, tone_description: e.target.value})}
                      className="flex-1 px-4 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 h-24" 
                      placeholder="e.g. Professional yet witty, data-driven, empathetic..."
                    />
                  </div>
                </div>

                <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-100 space-y-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                    <Globe size={14} /> Scrape Tone from URL
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="url" 
                      value={scrapeUrl}
                      onChange={e => setScrapeUrl(e.target.value)}
                      className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 text-sm" 
                      placeholder="https://your-blog.com/post"
                    />
                    <button 
                      type="button"
                      onClick={scrapeToneFromUrl}
                      disabled={loading}
                      className="px-4 py-2 bg-zinc-900 text-white rounded-lg text-xs font-bold hover:bg-zinc-800 disabled:opacity-50"
                    >
                      {loading ? <Loader2 className="animate-spin" size={14} /> : 'Analyze'}
                    </button>
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                  Save Persona
                </button>
              </form>
            </motion.div>
          )}

          {activeTab === 'training' && (
            <motion.div
              key="training"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <header>
                <h2 className="text-3xl font-bold tracking-tight">Train Your Assistant</h2>
                <p className="text-zinc-500 mt-1">Feed the AI your past content to learn your unique voice.</p>
              </header>

              <div className="grid grid-cols-3 gap-8">
                <div className="col-span-1 space-y-6">
                  <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
                    <h3 className="font-bold">Add Content</h3>
                    <div className="space-y-4">
                      <button 
                        onClick={() => {
                          const content = prompt('Paste your content here:');
                          if (content) addTrainingContent(content, 'Article');
                        }}
                        className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-100 hover:bg-zinc-50 transition-all text-sm font-medium"
                      >
                        Add Article <Plus size={16} />
                      </button>
                      <button 
                        onClick={() => {
                          const content = prompt('Paste your social post here:');
                          if (content) addTrainingContent(content, 'Social Post');
                        }}
                        className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-100 hover:bg-zinc-50 transition-all text-sm font-medium"
                      >
                        Add Social Post <Plus size={16} />
                      </button>
                      <button 
                        onClick={() => {
                          const content = prompt('Paste your email here:');
                          if (content) addTrainingContent(content, 'Email');
                        }}
                        className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-100 hover:bg-zinc-50 transition-all text-sm font-medium"
                      >
                        Add Email <Plus size={16} />
                      </button>
                      <button 
                        onClick={() => {
                          const url = prompt('Enter URL to scrape tone from:');
                          if (url) {
                            setScrapeUrl(url);
                            scrapeToneFromUrl();
                          }
                        }}
                        className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-100 hover:bg-zinc-50 transition-all text-sm font-medium"
                      >
                        Scrape from URL <Globe size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="bg-indigo-600 text-white p-6 rounded-2xl space-y-4">
                    <Sparkles size={24} />
                    <h3 className="font-bold">Voice Analysis</h3>
                    <p className="text-sm opacity-90">The AI has analyzed 12 pieces of content. Your voice is identified as "Authoritative, Visionary, and Concise".</p>
                  </div>
                </div>

                <div className="col-span-2 space-y-4">
                  <h3 className="font-bold text-lg">Training Library</h3>
                  <div className="space-y-4">
                    {trainingContent.map((item) => (
                      <div key={item.id} className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{item.type}</span>
                          <span className="text-xs text-zinc-400">{new Date(item.created_at!).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-zinc-600 line-clamp-3 leading-relaxed">{item.content}</p>
                      </div>
                    ))}
                    {trainingContent.length === 0 && (
                      <div className="bg-zinc-50 border-2 border-dashed border-zinc-200 rounded-2xl p-12 text-center">
                        <BookOpen className="mx-auto text-zinc-300 mb-4" size={48} />
                        <p className="text-zinc-500 font-medium">No training content yet. Add your first piece to start.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'content' && (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-5xl mx-auto space-y-8"
            >
              <header className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight">Content Lab</h2>
                  <p className="text-zinc-500 mt-1">Generate and refine brand-aligned content.</p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => {
                      const topic = prompt('What should the LinkedIn post be about?');
                      if (topic) generateDraft('LinkedIn Post', topic);
                    }}
                    disabled={loading}
                    className="px-4 py-2 bg-white border border-zinc-200 rounded-xl text-sm font-bold hover:bg-zinc-50 transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />} LinkedIn Post
                  </button>
                  <button 
                    onClick={async () => {
                      const topic = prompt('What is the source content/topic?');
                      if (topic) {
                        setLoading(true);
                        try {
                          const multi = await brandingService.generateMultiFormat(topic, ['LinkedIn', 'Twitter', 'Email'], persona);
                          for (const item of multi) {
                            await fetch('/api/drafts', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ title: `Multi: ${item.type}`, body: item.content, type: item.type, status: 'draft' })
                            });
                          }
                          fetchData();
                        } catch (err) { console.error(err); }
                        finally { setLoading(false); }
                      }
                    }}
                    disabled={loading}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Layers size={18} />} Multi-Format
                  </button>
                  <button 
                    onClick={() => {
                      const topic = prompt('What should the Blog post be about?');
                      if (topic) generateDraft('Blog Post', topic);
                    }}
                    disabled={loading}
                    className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />} Generate Blog
                  </button>
                </div>
              </header>

              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-4 space-y-4">
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                      <input 
                        type="text" 
                        placeholder="Search drafts..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
                      />
                    </div>
                    <select 
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
                    >
                      <option value="">All Formats</option>
                      <option value="LinkedIn Post">LinkedIn Post</option>
                      <option value="Blog Post">Blog Post</option>
                      <option value="Twitter">Twitter</option>
                      <option value="Email">Email</option>
                    </select>
                  </div>

                  <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-400 pt-2">Your Drafts</h3>
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                    {drafts.map((draft) => (
                      <button 
                        key={draft.id}
                        className="w-full text-left p-4 bg-white rounded-2xl border border-zinc-200 hover:border-zinc-900 transition-all group"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">{draft.type}</span>
                          <ChevronRight size={14} className="text-zinc-300 group-hover:text-zinc-900" />
                        </div>
                        <p className="font-bold text-sm line-clamp-1">{draft.title}</p>
                        <p className="text-xs text-zinc-500 mt-1">{new Date(draft.created_at!).toLocaleDateString()}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-span-8">
                  {drafts.length > 0 ? (
                    <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                      <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white rounded-xl border border-zinc-200 flex items-center justify-center">
                            <PenTool size={20} className="text-zinc-600" />
                          </div>
                          <div>
                            <h4 className="font-bold text-lg">{drafts[0].title}</h4>
                            <p className="text-xs text-zinc-500">Last edited: Just now</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              const date = prompt('Enter schedule date (YYYY-MM-DD HH:MM):');
                              if (date) {
                                // In a real app we'd update the draft status
                                alert(`Scheduled for ${date}`);
                              }
                            }}
                            className="p-2 text-zinc-400 hover:text-indigo-600 transition-colors"
                          >
                            <Calendar size={20} />
                          </button>
                          <button 
                            onClick={() => deleteDraft(drafts[0].id!)}
                            className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={20} />
                          </button>
                          <button className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all flex items-center gap-2">
                            <Send size={16} /> Publish
                          </button>
                        </div>
                      </div>
                      <div className="p-8 prose prose-zinc max-w-none">
                        <Markdown>{drafts[0].body}</Markdown>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border-2 border-dashed border-zinc-200 p-20 text-center">
                      <PenTool className="mx-auto text-zinc-300 mb-4" size={48} />
                      <h3 className="font-bold text-lg">No content drafts yet</h3>
                      <p className="text-zinc-500 mt-2 max-w-xs mx-auto">Use the generate buttons above to create your first brand-aligned piece of content.</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'engagement' && (
            <motion.div
              key="engagement"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <header>
                <h2 className="text-3xl font-bold tracking-tight">Engagement Hub</h2>
                <p className="text-zinc-500 mt-1">Maintain relationships with context-aware responses.</p>
              </header>

              <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                  <h3 className="font-bold">Recent Interactions</h3>
                  <button 
                    onClick={() => {
                      const user_name = prompt('User Name:');
                      const platform = prompt('Platform:');
                      const content = prompt('Content:');
                      if (user_name && platform && content) {
                        fetch('/api/interactions', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ user_name, platform, content, sentiment: 'Neutral' })
                        }).then(() => fetchData());
                      }
                    }}
                    className="text-xs font-bold text-indigo-600 flex items-center gap-1"
                  >
                    <Plus size={14} /> Add Interaction
                  </button>
                </div>
                <div className="divide-y divide-zinc-100">
                  {interactions.map((item) => (
                    <div key={item.id} className="p-6 flex gap-4 hover:bg-zinc-50 transition-colors">
                      <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center font-bold text-zinc-400">
                        {item.user_name[0]}
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-sm">{item.user_name} <span className="font-normal text-zinc-400 ml-1">on {item.platform}</span></p>
                          <div className="flex items-center gap-2">
                            {item.sentiment && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-100">{item.sentiment}</span>}
                            <span className="text-xs text-zinc-400">{new Date(item.created_at!).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <p className="text-sm text-zinc-600 italic">"{item.content}"</p>
                        {item.response && (
                          <div className="mt-3 p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                            <p className="text-xs font-bold text-indigo-600 mb-1 uppercase tracking-wider">Suggested Response</p>
                            <p className="text-sm text-zinc-800">{item.response}</p>
                          </div>
                        )}
                        <div className="pt-2 flex gap-3">
                          <button 
                            onClick={() => generateResponse(item)}
                            disabled={loading}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 disabled:opacity-50"
                          >
                            <Sparkles size={14} /> {item.response ? 'Regenerate' : 'AI Draft Response'}
                          </button>
                          <button className="text-xs font-bold text-zinc-400 hover:text-zinc-600">Dismiss</button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {interactions.length === 0 && (
                    <div className="p-12 text-center text-zinc-400 text-sm">No interactions recorded.</div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'analytics' && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-5xl mx-auto space-y-8"
            >
              <header>
                <h2 className="text-3xl font-bold tracking-tight">Strategy & Analytics</h2>
                <p className="text-zinc-500 mt-1">Data-driven insights to refine your branding strategy.</p>
              </header>

              <div className="grid grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-2xl border border-zinc-200 shadow-sm space-y-6">
                  <h3 className="font-bold text-lg">Content Mix</h3>
                  <div className="h-64 flex items-end gap-4 px-4">
                    {analytics?.contentTypes?.map((item: any, i: number) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2">
                        <motion.div 
                          initial={{ height: 0 }}
                          animate={{ height: `${(item.count / (analytics.summary.drafts || 1)) * 100}%` }}
                          className="w-full bg-zinc-900 rounded-t-lg"
                        />
                        <span className="text-[10px] font-bold text-zinc-400 truncate w-full text-center">{item.type}</span>
                      </div>
                    ))}
                    {(!analytics?.contentTypes || analytics.contentTypes.length === 0) && (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400 text-sm italic">
                        No content data yet
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
                    <h3 className="font-bold mb-4">Sentiment Distribution</h3>
                    <div className="space-y-4">
                      {analytics?.sentimentDistribution?.map((item: any, i: number) => (
                        <div key={i} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">{item.sentiment}</span>
                            <span className="font-bold">{item.count}</span>
                          </div>
                          <div className="w-full bg-zinc-100 h-2 rounded-full">
                            <div 
                              className={`h-full rounded-full ${
                                item.sentiment === 'Positive' ? 'bg-emerald-500' : 
                                item.sentiment === 'Critical' ? 'bg-red-500' : 'bg-indigo-500'
                              }`} 
                              style={{ width: `${(item.count / (analytics.summary.interactions || 1)) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                      {(!analytics?.sentimentDistribution || analytics.sentimentDistribution.length === 0) && (
                        <div className="text-zinc-400 text-sm italic">No sentiment data yet</div>
                      )}
                    </div>
                  </div>

                  <div className="bg-zinc-900 text-white p-6 rounded-2xl">
                    <h3 className="font-bold mb-2">Strategic Pivot Suggestion</h3>
                    <p className="text-sm opacity-80 leading-relaxed">
                      {analytics?.summary?.drafts > 5 
                        ? "Your content volume is healthy. Focus on deepening your 'Expertise' keywords to improve brand authority."
                        : "Start by generating more drafts to build a consistent presence and gather more data for analysis."}
                    </p>
                  </div>
                </div>
              </div>

              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xl">Competitor Intelligence</h3>
                  <button 
                    onClick={() => {
                      const name = prompt('Competitor Name:');
                      if (name) analyzeCompetitor(name);
                    }}
                    disabled={loading}
                    className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
                    Analyze Competitor
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {competitors.map((comp) => (
                    <div key={comp.id} className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-zinc-100 rounded-lg flex items-center justify-center font-bold text-zinc-400">
                          {comp.name[0]}
                        </div>
                        <h4 className="font-bold text-lg">{comp.name}</h4>
                      </div>
                      <div className="prose prose-sm prose-zinc max-w-none">
                        <Markdown>{comp.strategy}</Markdown>
                      </div>
                    </div>
                  ))}
                  {competitors.length === 0 && (
                    <div className="col-span-2 p-12 text-center bg-zinc-50 rounded-2xl border-2 border-dashed border-zinc-200 text-zinc-400">
                      No competitor analysis yet. Add one to see how you compare.
                    </div>
                  )}
                </div>
              </section>
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <header className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight">Settings & Data</h2>
                  <p className="text-zinc-500 mt-1">Manage your brand data and export your work.</p>
                </div>
                <button 
                  onClick={exportData}
                  className="px-6 py-3 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-all flex items-center gap-2 shadow-lg"
                >
                  <Send size={18} className="rotate-45" /> Export All Drafts
                </button>
              </header>

              <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-zinc-100">
                  <h3 className="font-bold">Brand Audit Logs</h3>
                  <p className="text-xs text-zinc-400 mt-1">Tracking all major changes to your personal brand.</p>
                </div>
                <div className="divide-y divide-zinc-100">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-4 flex items-center justify-between hover:bg-zinc-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-500">
                          <Target size={16} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-zinc-900">{log.action}</p>
                          <p className="text-xs text-zinc-500">{log.details}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-400">{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                  ))}
                  {auditLogs.length === 0 && (
                    <div className="p-12 text-center text-zinc-400 text-sm">No activity recorded yet.</div>
                  )}
                </div>
              </div>

              <div className="p-8 bg-zinc-50 rounded-2xl border border-zinc-200 text-center">
                <h4 className="font-bold text-zinc-900 mb-2">Danger Zone</h4>
                <p className="text-sm text-zinc-500 mb-4">Deleting your persona will reset all AI context. This action is irreversible.</p>
                <button className="px-4 py-2 border border-red-200 text-red-600 rounded-xl text-sm font-bold hover:bg-red-50 transition-colors">
                  Reset Brand Persona
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
