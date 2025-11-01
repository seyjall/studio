"use client";

import { useState } from 'react';
import { Send } from 'lucide-react';
import { format } from 'date-fns';
import Image from 'next/image';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  Timestamp,
} from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/use-auth';
import { useFirebase, useCollection } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useMemoFirebase } from '@/firebase/provider';
import type { Content, Reaction } from '@/app/dashboard/student/page';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  const contentQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'content'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: posts, isLoading: postsLoading } = useCollection<Content>(contentQuery);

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

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !user || (!body.trim() && !title.trim())) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Post title and content cannot be empty.',
      });
      return;
    }
    setIsPosting(true);

    try {
      const docData: Omit<Content, 'id' | 'createdAt'> = {
        adminId: user.uid,
        title: title.trim(),
        body: body.trim(),
        createdAt: serverTimestamp() as Timestamp,
      };

      if (imagePreview) {
        docData.imageUrl = imagePreview;
      }

      await addDoc(collection(firestore, 'content'), docData);

      toast({
        title: 'Success!',
        description: 'Your post has been created.',
      });

      // Reset form
      setTitle('');
      setBody('');
      setImagePreview(null);
      // Clear file input
      const fileInput = document.getElementById('picture') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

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

  const countReactions = (reactions: Reaction[] | undefined, type: 'like' | 'comment') => {
    if (!reactions) return 0;
    return reactions.filter(r => r.type === type).length;
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Create a New Post</CardTitle>
            <CardDescription>
              Share an announcement, resource, or update with the students.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreatePost} className="space-y-4">
              <Input
                placeholder="Post title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isPosting}
              />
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
              <div className="flex justify-between items-center">
                <Button variant="outline" asChild>
                  <label htmlFor="picture" className="cursor-pointer">
                    Add Image
                  </label>
                </Button>
                <Input id="picture" type="file" className="hidden" onChange={handleImageChange} accept="image/*" disabled={isPosting} />
                <Button type="submit" disabled={isPosting}>
                  {isPosting ? 'Posting...' : <><Send className="mr-2 h-4 w-4" /> Post</>}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Posts</CardTitle>
            <CardDescription>A list of your most recent posts.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {postsLoading && <p>Loading posts...</p>}
            {!postsLoading && posts?.length === 0 && <p className="text-muted-foreground">No posts yet.</p>}
            {posts?.slice(0, 3).map((post, index) => (
              <div key={post.id}>
                <div className="grid gap-2">
                  {post.imageUrl && (
                    <div className="relative aspect-video mb-2">
                      <Image src={post.imageUrl} alt="Post image" fill className="rounded-md object-cover" />
                    </div>
                  )}
                   <div>
                      <p className="font-semibold">{post.title}</p>
                      <p className="text-sm text-muted-foreground">{post.body.substring(0, 150)}{post.body.length > 150 ? '...' : ''}</p>
                   </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{post.createdAt ? format(post.createdAt.toDate(), 'MMM d, yyyy') : 'Just now'}</span>
                  </div>
                </div>
                {index < (posts.length > 3 ? 2 : posts.length -1) && <Separator className="my-4" />}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Engagement Overview</CardTitle>
            <CardDescription>Statistics for all posts.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-center">
             {postsLoading ? <p>Loading stats...</p> : (
                <>
                    <div>
                        <p className="text-2xl font-bold">{posts?.length ?? 0}</p>
                        <p className="text-sm text-muted-foreground">Total Posts</p>
                    </div>
                </>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
