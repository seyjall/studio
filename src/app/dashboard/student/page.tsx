"use client";

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Heart, MessageSquare } from 'lucide-react';
import Image from 'next/image';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Textarea } from '@/components/ui/textarea';
import { mockPosts, type Post } from '@/lib/mock-data';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/use-auth';

export default function StudentDashboard() {
  const [posts, setPosts] = useState<Post[]>(mockPosts);
  const { user } = useAuth();

  const handleLike = (postId: string) => {
    setPosts(currentPosts => 
      currentPosts.map(p => 
        p.id === postId ? { ...p, reactions: { ...p.reactions, likes: p.reactions.likes + 1 } } : p
      )
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {posts.map(post => (
        <Collapsible asChild key={post.id}>
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Avatar className="h-10 w-10 border">
                <AvatarImage src={post.author.avatarUrl} alt={post.author.name} />
                <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="grid gap-1">
                <p className="font-semibold">{post.author.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(post.timestamp), { addSuffix: true })}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              {post.imageUrl && (
                <div className="relative aspect-video mb-4">
                    <Image src={post.imageUrl} alt="Post image" fill className="rounded-md object-cover" />
                </div>
              )}
              <p className="text-sm text-foreground/90 whitespace-pre-wrap">{post.content}</p>
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-4">
              <div className="flex justify-between w-full text-sm text-muted-foreground">
                <span>{post.reactions.likes} Likes</span>
                <span>{post.reactions.comments.length} Comments</span>
              </div>
              <Separator />
              <div className="grid grid-cols-2 w-full gap-2">
                <Button variant="ghost" className="w-full" onClick={() => handleLike(post.id)}>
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
                      {post.reactions.comments.map(comment => (
                          <div key={comment.id} className="flex items-start gap-4">
                              <Avatar className="h-8 w-8 border">
                                  <AvatarImage src={comment.author.avatarUrl} alt={comment.author.name} />
                                  <AvatarFallback>{comment.author.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 space-y-1">
                                  <div className="flex items-center justify-between">
                                      <p className="font-semibold text-sm">{comment.author.name}</p>
                                      <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(comment.timestamp), { addSuffix: true })}</p>
                                  </div>
                                  <p className="text-sm text-foreground/90">{comment.text}</p>
                              </div>
                          </div>
                      ))}
                  </div>
                  <div className="flex w-full items-center gap-2">
                      <Avatar className="h-8 w-8 border">
                          <AvatarImage src={user?.avatarUrl} alt={user?.name} />
                          <AvatarFallback>{user?.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <Textarea placeholder="Write a comment..." className="min-h-[40px] flex-1" />
                      <Button>Post</Button>
                  </div>
              </CollapsibleContent>
            </CardFooter>
          </Card>
        </Collapsible>
      ))}
    </div>
  );
}
