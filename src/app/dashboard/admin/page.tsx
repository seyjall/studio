
"use client";

import { useState, useMemo } from 'react';
import { Send, Plus, X, BarChart2, Link2, Heart, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import Image from 'next/image';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from '@/hooks/use-auth';
import { useFirebase, useCollection } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useMemoFirebase } from '@/firebase/provider';
import type { Content, Reaction, PollVote } from '@/app/dashboard/student/page';
import { Progress } from '@/components/ui/progress';

function PostAnalyticsCard({ post }: { post: Content }) {
    const { firestore } = useFirebase();

    // --- Reactions (Likes/Comments) ---
    const reactionsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, `content/${post.id}/reactions`), orderBy('createdAt', 'desc'));
    }, [firestore, post.id]);
    const { data: reactions, isLoading: reactionsLoading } = useCollection<Reaction>(reactionsQuery);

    const likes = useMemo(() => reactions?.filter(r => r.type === 'like').length ?? 0, [reactions]);
    const comments = useMemo(() => reactions?.filter(r => r.type === 'comment').length ?? 0, [reactions]);

    // --- Polls (Votes) ---
    const votesQuery = useMemoFirebase(() => {
        if (!firestore || post.type !== 'poll') return null;
        return collection(firestore, `content/${post.id}/votes`);
    }, [firestore, post.id, post.type]);
    const { data: votes, isLoading: votesLoading } = useCollection<PollVote>(votesQuery);

    const totalVotes = votes?.length ?? 0;
    const pollResults = useMemo(() => {
        if (!post.options || !votes) return {};
        const results: Record<string, number> = {};
        post.options.forEach(option => results[option] = 0);
        votes.forEach(vote => {
            if (results[vote.option] !== undefined) {
                results[vote.option]++;
            }
        });
        return results;
    }, [post.options, votes]);

    const renderAnalytics = () => {
        if (post.type === 'poll') {
            return (
                <div className="space-y-3">
                    {post.options?.map((option, index) => {
                        const votesForOption = pollResults[option] ?? 0;
                        const percentage = totalVotes > 0 ? (votesForOption / totalVotes) * 100 : 0;
                        return (
                            <div key={index}>
                                <div className="flex justify-between items-center mb-1 text-sm">
                                    <span className="font-medium">{option}</span>
                                    <span className="text-muted-foreground">{votesForOption} {votesForOption === 1 ? 'vote' : 'votes'} ({percentage.toFixed(0)}%)</span>
                                </div>
                                <Progress value={percentage} className="h-2" />
                            </div>
                        )
                    })}
                    <p className="text-sm text-muted-foreground text-right pt-2">Total Votes: {totalVotes}</p>
                </div>
            )
        }
        
        return (
             <div className="flex gap-6 text-sm">
                <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-muted-foreground" />
                    <span>{likes} {likes === 1 ? 'Like' : 'Likes'}</span>
                </div>
                <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    <span>{comments} {comments === 1 ? 'Comment' : 'Comments'}</span>
                </div>
            </div>
        )
    }


    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{post.title}</CardTitle>
                        <CardDescription className="text-xs pt-1">
                            {post.createdAt ? format(post.createdAt.toDate(), 'MMM d, yyyy, h:mm a') : 'Just now'}
                        </CardDescription>
                    </div>
                    <span className="capitalize font-medium text-xs py-1 px-2 rounded-md bg-muted text-muted-foreground">{post.type}</span>
                </div>
            </CardHeader>
            <CardContent>
                {reactionsLoading || votesLoading ? <p>Loading analytics...</p> : renderAnalytics()}
            </CardContent>
        </Card>
    )
}


export default function AdminDashboard() {
  const { user } = useAuth();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState("announcement");
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  // Poll state
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  // Form state
  const [formUrl, setFormUrl] = useState('');

  const contentQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'content'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: posts, isLoading: postsLoading } = useCollection<Content>(contentQuery);
  
  const reactionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'reactions'));
  }, [firestore]);
  const { data: allReactions } = useCollection<Reaction>(reactionsQuery);

  const totalLikes = useMemo(() => allReactions?.filter(r => r.type === 'like').length ?? 0, [allReactions]);
  const totalComments = useMemo(() => allReactions?.filter(r => r.type === 'comment').length ?? 0, [allReactions]);


  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const resetForm = () => {
    setTitle('');
    setBody('');
    setImagePreview(null);
    setPollOptions(['', '']);
    setFormUrl('');
    const fileInput = document.getElementById('picture') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !user || !title.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Post title cannot be empty.',
      });
      return;
    }

    let docData: Omit<Content, 'id' | 'createdAt' | 'author' | 'reactions' | 'votes'> & { createdAt: any } = {
        adminId: user.uid,
        title: title.trim(),
        type: activeTab as 'announcement' | 'poll' | 'form',
        createdAt: serverTimestamp(),
    };
    
    // Add content-specific data
    switch(activeTab) {
        case 'announcement':
            if (!body.trim()) {
                toast({ variant: 'destructive', title: 'Error', description: 'Announcement content cannot be empty.' });
                return;
            }
            docData.body = body.trim();
            if (imagePreview) docData.imageUrl = imagePreview;
            break;
        case 'poll':
            const validOptions = pollOptions.map(opt => opt.trim()).filter(opt => opt !== '');
            if (validOptions.length < 2) {
                toast({ variant: 'destructive', title: 'Error', description: 'Polls must have at least two options.' });
                return;
            }
            docData.options = validOptions;
            break;
        case 'form':
            if (!formUrl.trim() || !formUrl.startsWith('http')) {
                toast({ variant: 'destructive', title: 'Error', description: 'Please enter a valid URL for the form.' });
                return;
            }
            docData.formUrl = formUrl.trim();
            if (body.trim()) docData.body = body.trim();
            break;
    }


    setIsPosting(true);

    try {
      await addDoc(collection(firestore, 'content'), docData);

      toast({
        title: 'Success!',
        description: `Your ${activeTab} has been created.`,
      });

      resetForm();

    } catch (error: any) {
      console.error('Error creating post: ', error);
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: error.message || 'There was a problem with your request.',
      });
    } finally {
      setIsPosting(false);
    }
  };

  const handlePollOptionChange = (index: number, value: string) => {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  };

  const addPollOption = () => {
    setPollOptions([...pollOptions, '']);
  };

  const removePollOption = (index: number) => {
    if (pollOptions.length <= 2) return; // Must have at least 2 options
    const newOptions = pollOptions.filter((_, i) => i !== index);
    setPollOptions(newOptions);
  };


  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Create New Content</CardTitle>
            <CardDescription>
              Choose the type of content you want to share with students.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="announcement">Announcement</TabsTrigger>
                <TabsTrigger value="poll"><BarChart2 className="mr-2 h-4 w-4"/>Poll</TabsTrigger>
                <TabsTrigger value="form"><Link2 className="mr-2 h-4 w-4"/>Form</TabsTrigger>
              </TabsList>

              <form onSubmit={handleCreatePost} className="space-y-4 pt-4">
                 <Input
                    placeholder="Content title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={isPosting}
                  />

                <TabsContent value="announcement" className="m-0 space-y-4">
                  <Textarea
                    placeholder="What's on your mind?"
                    className="min-h-[120px]"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    disabled={isPosting}
                  />
                  {imagePreview && (
                    <div className="relative">
                      <Image
                        src={imagePreview}
                        alt="Image preview"
                        width={500}
                        height={300}
                        className="rounded-md object-cover w-full aspect-video"
                      />
                    </div>
                  )}
                   <Button variant="outline" asChild className="w-fit">
                      <label htmlFor="picture" className="cursor-pointer">
                        Add Image
                      </label>
                    </Button>
                    <Input id="picture" type="file" className="hidden" onChange={handleImageChange} accept="image/*" disabled={isPosting} />
                </TabsContent>

                <TabsContent value="poll" className="m-0 space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Poll Options</label>
                        {pollOptions.map((option, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <Input 
                                    placeholder={`Option ${index + 1}`}
                                    value={option}
                                    onChange={(e) => handlePollOptionChange(index, e.target.value)}
                                    disabled={isPosting}
                                />
                                {pollOptions.length > 2 && (
                                    <Button 
                                        type="button" 
                                        variant="ghost" 
                                        size="icon" 
                                        onClick={() => removePollOption(index)} 
                                        disabled={isPosting}
                                    >
                                        <X className="h-4 w-4"/>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                     <Button type="button" variant="outline" onClick={addPollOption} disabled={isPosting}>
                        <Plus className="mr-2 h-4 w-4"/> Add Option
                    </Button>
                </TabsContent>

                <TabsContent value="form" className="m-0 space-y-4">
                    <Input
                        placeholder="https://forms.gle/example"
                        value={formUrl}
                        onChange={(e) => setFormUrl(e.target.value)}
                        disabled={isPosting}
                        type="url"
                    />
                    <Textarea
                        placeholder="Optional: Add a short description for the form."
                        className="min-h-[80px]"
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        disabled={isPosting}
                    />
                </TabsContent>

                <div className="flex justify-end items-center pt-4">
                    <Button type="submit" disabled={isPosting}>
                      {isPosting ? 'Posting...' : <><Send className="mr-2 h-4 w-4" /> Post Content</>}
                    </Button>
                </div>
              </form>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Content Analytics</CardTitle>
            <CardDescription>Analytics for your most recent content.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {postsLoading && <p>Loading posts...</p>}
            {!postsLoading && posts?.length === 0 && <p className="text-muted-foreground">No content created yet.</p>}
            {posts?.map((post) => (
              <PostAnalyticsCard key={post.id} post={post} />
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Engagement Overview</CardTitle>
            <CardDescription>Statistics for all content.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-center">
             {postsLoading ? <p>Loading stats...</p> : (
                <>
                    <div>
                        <p className="text-2xl font-bold">{posts?.length ?? 0}</p>
                        <p className="text-sm text-muted-foreground">Total Posts</p>
                    </div>
                     <div>
                        <p className="text-2xl font-bold">{totalLikes + totalComments}</p>
                        <p className="text-sm text-muted-foreground">Total Reactions</p>
                    </div>
                     <div>
                        <p className="text-2xl font-bold">{totalLikes}</p>
                        <p className="text-sm text-muted-foreground">Total Likes</p>
                    </div>
                     <div>
                        <p className="text-2xl font-bold">{totalComments}</p>
                        <p className="text-sm text-muted-foreground">Total Comments</p>
                    </div>
                </>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
    