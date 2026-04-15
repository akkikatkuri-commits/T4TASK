import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { Settings, FileText, Image as ImageIcon, Tag, Layout } from 'lucide-react';

export default function CreatePostPage() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tags, setTags] = useState('');
  const [category, setCategory] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [status, setStatus] = useState('published');
  const [loading, setLoading] = useState(false);
  const { token, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // We'll allow publishing even with minimal info, 
    // but we'll at least warn if the title is missing.
    const finalTitle = title.trim() || "Untitled Story";
    const finalContent = (content && content !== '<p><br></p>') ? content : "No content provided.";

    setLoading(true);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          title: finalTitle, 
          content: finalContent, 
          image_url: imageUrl,
          tags,
          category,
          excerpt,
          status
        }),
      });

      if (res.ok) {
        toast.success('Story published successfully!');
        navigate('/');
      } else {
        const data = await res.json();
        if (res.status === 401) {
          toast.error('Session expired or account deleted. Please login again.');
          logout();
          navigate('/login');
          return;
        }
        toast.error(data.error || 'Failed to publish story');
      }
    } catch (err) {
      toast.error('Something went wrong. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold tracking-tight">Create New Story</h1>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => navigate('/')}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? 'Publishing...' : 'Publish Story'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="editor" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="editor" className="flex items-center gap-2">
            <FileText className="h-4 w-4" /> Editor
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" /> Post Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="editor" className="space-y-6 animate-in fade-in duration-300">
          <Card>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Title</label>
                <Input 
                  placeholder="Enter a catchy title..." 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-3xl font-bold h-16 border-none px-0 focus-visible:ring-0 placeholder:opacity-50"
                  required 
                />
              </div>
              
              <div className="space-y-2 min-h-[500px] flex flex-col">
                <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Content</label>
                <ReactQuill 
                  theme="snow" 
                  value={content} 
                  onChange={setContent}
                  placeholder="Tell your story..."
                  className="flex-1 quill-editor"
                  modules={{
                    toolbar: [
                      [{ 'header': [1, 2, 3, false] }],
                      ['bold', 'italic', 'underline', 'strike'],
                      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                      ['link', 'blockquote', 'code-block'],
                      ['clean']
                    ],
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ImageIcon className="h-5 w-5" /> Visuals & Meta
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Cover Image URL</label>
                  <Input 
                    placeholder="https://images.unsplash.com/..." 
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                  {imageUrl && (
                    <div className="mt-2 rounded-lg overflow-hidden border aspect-video">
                      <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Excerpt (Short Summary)</label>
                  <Textarea 
                    placeholder="Briefly describe what this story is about..." 
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    className="h-24 resize-none"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Tag className="h-5 w-5" /> Organization
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <Input 
                    placeholder="e.g. Technology, Lifestyle, Travel" 
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tags (Comma separated)</label>
                  <Input 
                    placeholder="e.g. react, node, tutorial" 
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Publishing Status</label>
                  <select 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      
      <style>{`
        .quill-editor .ql-container {
          font-size: 1.125rem;
          border-bottom-left-radius: 0.5rem;
          border-bottom-right-radius: 0.5rem;
        }
        .quill-editor .ql-toolbar {
          border-top-left-radius: 0.5rem;
          border-top-right-radius: 0.5rem;
          background: var(--muted);
        }
      `}</style>
    </div>
  );
}
