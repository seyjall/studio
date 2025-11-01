
"use client";

import { useState, useEffect, useMemo } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { Heart, MessageSquare, BarChart3, Link2 } from 'lucide-react';
import Image from 'next/image';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  doc,
  getDoc,
  getDocs,
  where,
  Timestamp,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { useAuth as useAppAuth, type AppUser } from '@/hooks/use-auth';
import { useCollection, useFirebase } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { useToast } from '@/hooks/use-toast';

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
  createdAt: Timestamp; // Firestore Timestamp
  author?: AppUser; // Populated client-side
}

export interface PollVote {
    id: string;
    studentId: string;
    option: string;
    createdAt: Timestamp;
}

export interface Content {
  id: string;
  adminId: string;
  title: string;
  body?: string;
  imageUrl?: string;
  createdAt: Timestamp; // Firestore Timestamp
  type: 'announcement' | 'poll' | 'form';
  options?: string[];
  formUrl?: string;
  author?: PostAuthor; // Populated client-side
  reactions?: Reaction[]; // Populated client-side
  votes?: PollVote[]; // Populated client-side
}

const useUsers = () => {
    const { firestore } = useFirebase();
    const [users, setUsers] = useState<Record<string, AppUser>>({});

    const fetchUser = useMemo(() => async (uid: string) => {
        if (!firestore || users[uid]) return;
        try {
            const userRef = doc(firestore, 'users', uid);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                setUsers(prev => ({ ...prev, [uid]: userSnap.data() as AppUser }));
            }
        } catch (error) {
            console.error("Error fetching user:", error);
        }
    }, [firestore, users]);


    return { users, fetchUser };
}


const useContent = () => {
    const { firestore } = useFirebase();
    const [posts, setPosts] = useState<Content[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const contentQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'content'), orderBy('createdAt', 'desc'));
    }, [firestore]);

    const { data: rawPosts } = useCollection<Content>(contentQuery);

    useEffect(() => {
        if (!rawPosts || !firestore) {
            if(rawPosts === null && firestore) setIsLoading(false);
            return;
        }

        const fetchAuthors = async () => {
            const postsWithAuthors = await Promise.all(
                rawPosts.map(async (post) => {
                    if (!post.adminId) return post;
                    try {
                        const authorRef = doc(firestore, 'users', post.adminId);
                        const authorSnap = await getDoc(authorRef);
                        if (authorSnap.exists()) {
                            return { ...post, author: authorSnap.data() as PostAuthor };
                        }
                    } catch (e) {
                        console.error("Error fetching author for post", post.id, e);
                    }
                    return post; // Return post even if author fetch fails
                })
            );
            setPosts(postsWithAuthors);
            setIsLoading(false);
        };

        fetchAuthors();
    }, [rawPosts, firestore]);

    return { posts, isLoading };
};


export default function StudentDashboard() {
  const { user } = useAppAuth();
  const { firestore } = useFirebase();
  const { posts, isLoading: postsLoading } = useContent();
  const { toast } = useToast();

  const [newComments, setNewComments] = useState<{ [key: string]: string }>({});

  const handlePostComment = async (postId: string) => {
    if (!firestore || !user || !newComments[postId]?.trim()) return;

    const commentText = newComments[postId].trim();

    const reactionData = {
        studentId: user.uid,
        contentId: postId,
        type: 'comment' as const,
        comment: commentText,
        createdAt: serverTimestamp(),
    };

    try {
        await addDoc(collection(firestore, `content/${postId}/reactions`), reactionData);
        setNewComments(prev => ({ ...prev, [postId]: '' }));
        toast({ title: "Comment posted!", description: `Your comment has been submitted.` });
    } catch (error: any) {
        console.error("Error posting comment: ", error);
        toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const handleLike = async (postId: string) => {
    if (!firestore || !user) return;
    try {
        const reactionsRef = collection(firestore, `content/${postId}/reactions`);
        const q = query(reactionsRef, where("studentId", "==", user.uid), where("type", "==", "like"));
        const existingLikes = await getDocs(q);

        if (existingLikes.empty) {
            await addDoc(reactionsRef, {
                studentId: user.uid,
                contentId: postId,
                type: 'like',
                createdAt: serverTimestamp(),
            });
            toast({ title: "Post liked!", description: "You've successfully liked the post." });
        } else {
             // Unlike post
            const batch = writeBatch(firestore);
            existingLikes.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
            toast({ title: "Post unliked" });
        }
    } catch (error: any) {
        console.error("Error liking post: ", error);
        toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const handleVote = async (postId: string, option: string) => {
    if (!firestore || !user) return;
    try {
        const votesRef = collection(firestore, `content/${postId}/votes`);
        const q = query(votesRef, where("studentId", "==", user.uid));
        const userVote = await getDocs(q);

        if (userVote.empty) {
            await addDoc(votesRef, {
                studentId: user.uid,
                option: option,
                createdAt: serverTimestamp(),
            });
            toast({ title: "Vote cast!", description: `You voted for "${option}".` });
        } else {
            toast({ title: "Already Voted", description: "You have already cast your vote on this poll."});
        }
    } catch (error: any) {
        console.error("Error casting vote: ", error);
        toast({ variant: "destructive", title: "Error", description: error.message });
    }
  }


  if (postsLoading) {
    return <div className="text-center p-8">Loading feed...</div>
  }
  
  if (posts.length === 0) {
      return <div className="text-center p-8 text-muted-foreground">No content has been posted yet.</div>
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
          onVote={handleVote}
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
  onVote: (postId: string, option: string) => void;
  commentText: string;
  onCommentChange: (text: string) => void;
}

function PostCard({ post, user, onLike, onComment, onVote, commentText, onCommentChange }: PostCardProps) {
    const { firestore } = useFirebase();
    const { users, fetchUser } = useUsers();
    
    // --- Reactions (Likes/Comments) ---
    const reactionsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, `content/${post.id}/reactions`), orderBy('createdAt', 'desc'));
    }, [firestore, post.id]);
    const { data: reactions, isLoading: reactionsLoading } = useCollection<Reaction>(reactionsQuery);

    const userHasLiked = useMemo(() => reactions?.some(r => r.type === 'like' && r.studentId === user?.uid), [reactions, user]);
    const likes = reactions?.filter(r => r.type === 'like').length ?? 0;
    const allComments = reactions?.filter(r => r.type === 'comment') ?? [];
    const comments = useMemo(() => {
        return allComments.slice(0, 3).sort((a, b) => a.createdAt.toMillis() - b.createdAt.toMillis());
    }, [allComments]);
    const totalComments = allComments.length;

    // --- Polls (Votes) ---
    const votesQuery = useMemoFirebase(() => {
        if (!firestore || post.type !== 'poll') return null;
        return collection(firestore, `content/${post.id}/votes`);
    }, [firestore, post.id, post.type]);
    const { data: votes, isLoading: votesLoading } = useCollection<PollVote>(votesQuery);

    const userVote = useMemo(() => votes?.find(v => v.studentId === user?.uid), [votes, user]);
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


    useEffect(() => {
        if (comments.length > 0) {
            comments.forEach(comment => {
                if(comment.studentId) fetchUser(comment.studentId);
            });
        }
    }, [comments, fetchUser]);


    const getCommentAuthor = (studentId: string): AppUser | undefined => {
        return users[studentId];
    };

    const renderContent = () => {
        switch(post.type) {
            case 'poll':
                return (
                    <div className="space-y-2">
                        {post.options?.map((option, index) => {
                            const isVotedOption = userVote?.option === option;
                            const canVote = !userVote;
                            const votesForOption = pollResults[option] ?? 0;
                            const percentage = totalVotes > 0 ? (votesForOption / totalVotes) * 100 : 0;
                            
                            return (
                                <Button 
                                    key={index} 
                                    variant={isVotedOption ? "secondary" : "outline"} 
                                    className="w-full justify-start relative h-auto p-0 overflow-hidden"
                                    onClick={() => canVote && onVote(post.id, option)}
                                    disabled={!canVote}
                                >
                                    <div className="absolute top-0 left-0 h-full bg-primary/20" style={{ width: `${percentage}%` }}/>
                                    <div className="relative z-10 w-full flex justify-between items-center p-2">
                                        <span>{option}</span>
                                        {!canVote && <span className="text-sm font-semibold">{percentage.toFixed(0)}%</span>}
                                    </div>
                                </Button>
                            )
                        })}
                        <p className="text-xs text-muted-foreground text-right">{totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}</p>
                    </div>
                );
            case 'form':
                return (
                    <div>
                        {post.body && <p className="text-sm text-foreground/90 whitespace-pre-wrap mb-4">{post.body}</p>}
                        <Button asChild>
                            <a href={post.formUrl} target="_blank" rel="noopener noreferrer">
                                <Link2 className="mr-2 h-4 w-4" /> Go to Form
                            </a>
                        </Button>
                    </div>
                );
            case 'announcement':
            default:
                return (
                    <>
                        {post.imageUrl && (
                          <div className="relative aspect-video mb-4">
                              <Image src={post.imageUrl} alt={post.title} fill className="rounded-md object-cover" />
                          </div>
                        )}
                        <p className="text-sm text-foreground/90 whitespace-pre-wrap">{post.body}</p>
                    </>
                );
        }
    }

    return (
        <Collapsible asChild>
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Avatar className="h-10 w-10 border">
                <AvatarImage src={post.author?.avatarUrl} alt={post.author?.name} />
                <AvatarFallback>{post.author?.name?.charAt(0) ?? 'A'}</AvatarFallback>
              </Avatar>
              <div className="grid gap-1 flex-1">
                <p className="font-semibold">{post.author?.name ?? 'Admin'}</p>
                <p className="text-sm text-muted-foreground">
                  {post.createdAt ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                </p>
              </div>
              <div className="capitalize font-medium text-xs py-1 px-2 rounded-md bg-muted text-muted-foreground">{post.type}</div>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold mb-2">{post.title}</p>
              {renderContent()}
            </CardContent>
            {post.type !== 'poll' && (
                <CardFooter className="flex flex-col items-start gap-4">
                <div className="flex justify-between w-full text-sm text-muted-foreground">
                    <span>{likes} {likes === 1 ? 'Like' : 'Likes'}</span>
                    <span>{totalComments} {totalComments === 1 ? 'Comment' : 'Comments'}</span>
                </div>
                <Separator />
                <div className="grid grid-cols-2 w-full gap-2">
                    <Button variant={userHasLiked ? "secondary" : "ghost"} className="w-full" onClick={() => onLike(post.id)}>
                    <Heart className={`mr-2 h-4 w-4 ${userHasLiked ? 'text-red-500 fill-current' : ''}`} /> Like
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
                        {reactionsLoading ? <p className="text-sm text-muted-foreground">Loading comments...</p> 
                        : comments.length === 0 ? <p className="text-sm text-muted-foreground">No comments yet.</p>
                        : comments.map(comment => {
                            const author = getCommentAuthor(comment.studentId);
                            if (!author) return <div key={comment.id} className="flex items-start gap-4"><div className="text-sm text-muted-foreground">Loading comment...</div></div>;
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
                        { totalComments > 3 && (
                            <p className="text-sm text-muted-foreground text-center">
                                View all {totalComments} comments
                            </p>
                        )}
                    </div>
                    {user && (
                        <div className="flex w-full items-center gap-2 pt-4">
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
            )}
          </Card>
        </Collapsible>
    )
}

    