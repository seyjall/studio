"use client";

import { useState } from 'react';
import { BarChart as BarChartIcon, Image as ImageIcon, Send } from 'lucide-react';
import { format } from 'date-fns';
import Image from 'next/image';
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from "@/components/ui/chart";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { engagementData, mockPosts, totalStats } from '@/lib/mock-data';
import { Separator } from '@/components/ui/separator';

const chartConfig = {
  likes: {
    label: "Likes",
    color: "hsl(var(--primary))",
  },
  comments: {
    label: "Comments",
    color: "hsl(var(--accent))",
  },
} satisfies ChartConfig;

export default function AdminDashboard() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);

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
            <form className="space-y-4">
              <Textarea
                placeholder="What's on your mind?"
                className="min-h-[120px]"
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
                <Input id="picture" type="file" className="hidden" onChange={handleImageChange} accept="image/*" />
                <Button variant="outline" asChild>
                   <label htmlFor="picture" className="cursor-pointer">
                    <ImageIcon className="mr-2 h-4 w-4" />
                    Add Image
                  </label>
                </Button>
                <Button>
                  <Send className="mr-2 h-4 w-4" />
                  Post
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
                {mockPosts.slice(0, 3).map((post, index) => (
                    <div key={post.id}>
                        <div className="grid gap-1">
                            {post.imageUrl && (
                                <div className="relative aspect-video mb-2">
                                    <Image src={post.imageUrl} alt="Post image" fill className="rounded-md object-cover" />
                                </div>
                            )}
                            <p className="font-medium">{post.content.substring(0, 100)}...</p>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>{format(new Date(post.timestamp), "MMM d, yyyy")}</span>
                                <div className="flex items-center gap-1">
                                    <span>{post.reactions.likes} likes</span>
                                    <span>·</span>
                                    <span>{post.reactions.comments.length} comments</span>
                                </div>
                            </div>
                        </div>
                        {index < 2 && <Separator className="my-4" />}
                    </div>
                ))}
            </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Engagement Overview</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold">{totalStats.posts}</p>
              <p className="text-sm text-muted-foreground">Total Posts</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{totalStats.reactions}</p>
              <p className="text-sm text-muted-foreground">Total Likes</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{totalStats.comments}</p>
              <p className="text-sm text-muted-foreground">Total Comments</p>
            </div>
            <div>
              <p className="text-2xl font-bold">
                {totalStats.posts > 0 ? ((totalStats.reactions + totalStats.comments) / totalStats.posts).toFixed(1) : 0}
              </p>
              <p className="text-sm text-muted-foreground">Avg. Engagement</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Engagement Per Post</CardTitle>
                <CardDescription>Likes and comments on recent posts.</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="h-[250px] w-full">
                    <BarChart accessibilityLayer data={engagementData}>
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey="name"
                            tickLine={false}
                            tickMargin={10}
                            axisLine={false}
                            tickFormatter={(value) => value}
                        />
                        <ChartTooltip
                            cursor={false}
                            content={<ChartTooltipContent indicator="dot" />}
                        />
                        <Bar dataKey="likes" fill="var(--color-likes)" radius={4} />
                        <Bar dataKey="comments" fill="var(--color-comments)" radius={4} />
                    </BarChart>
                </ChartContainer>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
