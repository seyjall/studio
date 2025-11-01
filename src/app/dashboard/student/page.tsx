"use client";

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Heart, MessageSquare } from 'lucide-react';
import Image from 'next/image';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { useAuth, type AppUser } from '@/hooks/use-auth';
import { useCollection, useFirebase } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';

// Define more specific types based on backend.json
export interface PostAuthor {
  uid: string;
  name: string;
  avatarUrl: string;
}

export interface Reaction {
  id: string;
  studentId: string;
  contentId: string;
  type: 'like' | 'comment';
  comment?: string;
  createdAt: any; // Firestore Timestamp
  author: AppUser; // Populated client-side
}

export interface Content {
  id: string;
  adminId: string;
  title: string;
  body: string;
  imageUrl?: string;
  createdAt: any; // Firestore Timestamp
  author: PostAuthor; // Populated client-side
  reactions?: Reaction[]; // Populated client-side
}


export default function StudentDashboard() {
  const { user } = useAuth();
  const { firestore } = useFirebase();

  const contentQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'content'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: posts, isLoading: postsLoading } = useCollection<Content>(contentQuery);
  const [newComments, setNewComments] = useState<{ [key: string]: string }>({});

  const handlePostComment = async (postId: string) => {
    if (!firestore || !user || !newComments[postId]?.trim()) return;

    const commentText = newComments[postId].trim();

    try {
      await addDoc(collection(firestore, `content/${postId}/reactions`), {
        studentId: user.uid,
        contentId: postId,
        type: 'comment',
        comment: commentText,
        createdAt: serverTimestamp(),
      });
      // Clear the input field after successful submission
      setNewComments(prev => ({ ...prev, [postId]: '' }));
    } catch (error) {
      console.error("Error posting comment: ", error);
      // Optionally: show a toast notification for the error
    }
  };

  const handleLike = async (postId: string) => {
    if (!firestore || !user) return;
    try {
        await addDoc(collection(firestore, `content/${postId}/reactions`), {
            studentId: user.uid,
            contentId: postId,
            type: 'like',
            createdAt: serverTimestamp(),
        });
    } catch (error) {
        console.error("Error liking post: ", error);
    }
  };


  if (postsLoading) {
    return <div>Loading posts...</div>
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {posts?.map(post => (
        <PostCard 
          key={post.id} 
          post={post} 
          user={user} 
          onLike={handleLike} 
          onComment={handlePostComment}
          commentText={newComments[post.id] || ''}
          onCommentChange={(text) => setNewComments(prev => ({ ...prev, [post.id]: text }))}
        />
      ))}
    </div>
  );
}

interface PostCardProps {
  post: Content;
  user: AppUser | null;
  onLike: (postId: string) => void;
  onComment: (postId: string) => void;
  commentText: string;
  onCommentChange: (text: string) => void;
}

function PostCard({ post, user, onLike, onComment, commentText, onCommentChange }: PostCardProps) {
    const { firestore } = useFirebase();
    
    const reactionsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, `content/${post.id}/reactions`), orderBy('createdAt', 'asc'));
    }, [firestore, post.id]);

    const { data: reactions } = useCollection<Reaction>(reactionsQuery);

    const likes = reactions?.filter(r => r.type === 'like').length ?? 0;
    const comments = reactions?.filter(r => r.type === 'comment') ?? [];

    // This is a placeholder for author details. In a real app, you'd fetch this.
    const getCommentAuthor = (studentId: string): AppUser => {
        return { 
            uid: studentId, 
            name: 'Student', 
            email: 'student@example.com', 
            role: 'student' as any, 
            avatarUrl: `https://picsum.photos/seed/${studentId}/40/40`
        };
    };

    return (
        <Collapsible asChild>
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Avatar className="h-10 w-10 border">
                <AvatarImage src={post.author?.avatarUrl} alt={post.author?.name} />
                <AvatarFallback>{post.author?.name?.charAt(0) ?? 'A'}</AvatarFallback>
              </Avatar>
              <div className="grid gap-1">
                <p className="font-semibold">{post.author?.name ?? 'Admin'}</p>
                <p className="text-sm text-muted-foreground">
                  {post.createdAt ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold mb-2">{post.title}</p>
              {post.imageUrl && (
                <div className="relative aspect-video mb-4">
                    <Image src={post.imageUrl} alt="Post image" fill className="rounded-md object-cover" />
                </div>
              )}
              <p className="text-sm text-foreground/90 whitespace-pre-wrap">{post.body}</p>
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-4">
              <div className="flex justify-between w-full text-sm text-muted-foreground">
                <span>{likes} Likes</span>
                <span>{comments.length} Comments</span>
              </div>
              <Separator />
              <div className="grid grid-cols-2 w-full gap-2">
                <Button variant="ghost" className="w-full" onClick={() => onLike(post.id)}>
                  <Heart className="mr-2 h-4 w-4" /> Like
                </Button>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full">
                      <MessageSquare className="mr-2 h-4 w-4" /> Comment
                  </Button>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent className="w-full space-y-4 pt-4">
                  <Separator />
                  <div className="space-y-4">
                      {comments.map(comment => {
                          const author = getCommentAuthor(comment.studentId);
                          return (
                              <div key={comment.id} className="flex items-start gap-4">
                                  <Avatar className="h-8 w-8 border">
                                      <AvatarImage src={author.avatarUrl} alt={author.name} />
                                      <AvatarFallback>{author.name.charAt(0)}</AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 space-y-1">
                                      <div className="flex items-center justify-between">
                                          <p className="font-semibold text-sm">{author.name}</p>
                                          <p className="text-xs text-muted-foreground">
                                            {comment.createdAt ? formatDistanceToNow(comment.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                                          </p>
                                      </div>
                                      <p className="text-sm text-foreground/90">{comment.comment}</p>
                                  </div>
                              </div>
                          )
                      })}
                  </div>
                  {user && (
                    <div className="flex w-full items-center gap-2">
                        <Avatar className="h-8 w-8 border">
                            <AvatarImage src={user.avatarUrl} alt={user.name} />
                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <Textarea 
                          placeholder="Write a comment..." 
                          className="min-h-[40px] flex-1"
                          value={commentText}
                          onChange={(e) => onCommentChange(e.target.value)}
                        />
                        <Button onClick={() => onComment(post.id)}>Post</Button>
                    </div>
                  )}
              </CollapsibleContent>
            </CardFooter>
          </Card>
        </Collapsible>
    )
}