
export type Post = {
  id: string;
  author: {
    name: string;
    avatarUrl: string;
  };
  content: string;
  timestamp: string;
  imageUrl?: string;
  reactions: {
    likes: number;
    comments: Comment[];
  };
};

export type Comment = {
  id: string;
  author: {
    name: string;
    avatarUrl: string;
  };
  text: string;
  timestamp: string;
};

export type Notification = {
  id: string;
  author: {
    name: string;
    avatarUrl: string;
  };
  text: string;
  timestamp: string;
};


export const mockPosts: Post[] = [
  {
    id: 'post1',
    author: {
      name: 'Dr. Evelyn Reed',
      avatarUrl: 'https://picsum.photos/seed/admin1/40/40',
    },
    content: 'Reminder: The deadline for the Mid-term project proposal is this Friday, October 27th. Please submit your proposals via the student portal. Office hours are available on Wednesday from 2-4 PM for any questions.',
    timestamp: '2023-10-23T10:00:00Z',
    reactions: {
      likes: 12,
      comments: [
        {
          id: 'comment1',
          author: { name: 'Alice', avatarUrl: 'https://picsum.photos/seed/student1/40/40' },
          text: 'Thanks for the reminder!',
          timestamp: '2023-10-23T10:05:00Z'
        },
      ],
    },
  },
  {
    id: 'post2',
    author: {
      name: 'Dr. Evelyn Reed',
      avatarUrl: 'https://picsum.photos/seed/admin1/40/40',
    },
    content: 'Great news! We have a guest lecture next Monday by Dr. Alan Grant from the University of Montana. He will be speaking about his recent findings in paleontology. The lecture will be in Hall C at 11 AM. Attendance is highly recommended.',
    timestamp: '2023-10-20T14:30:00Z',
    imageUrl: 'https://picsum.photos/seed/post2-img/600/400',
    reactions: {
      likes: 38,
      comments: [
        {
          id: 'comment2',
          author: { name: 'Bob', avatarUrl: 'https://picsum.photos/seed/student2/40/40' },
          text: 'This sounds amazing!',
          timestamp: '2023-10-20T15:00:00Z'
        },
        {
          id: 'comment3',
          author: { name: 'Charlie', avatarUrl: 'https://picsum.photos/seed/student3/40/40' },
          text: 'Will it be recorded?',
          timestamp: '2023-10-20T16:15:00Z'
        },
      ],
    },
  },
   {
    id: 'post3',
    author: {
      name: 'Dr. Evelyn Reed',
      avatarUrl: 'https://picsum.photos/seed/admin1/40/40',
    },
    content: 'The library will be closed this weekend for system upgrades. Please plan accordingly and borrow any necessary materials by Friday evening. Online resources will remain available.',
    timestamp: '2023-10-18T09:00:00Z',
    reactions: {
      likes: 5,
      comments: [],
    },
  },
];

export const notifications: Notification[] = [
  {
    id: 'notif1',
    author: { name: 'Sejal', avatarUrl: 'https://picsum.photos/seed/student1/40/40' },
    text: 'commented on your post: "Great news! We have a guest lecture..."',
    timestamp: '2023-10-24T09:15:00Z'
  },
  {
    id: 'notif2',
    author: { name: 'John', avatarUrl: 'https://picsum.photos/seed/student2/40/40' },
    text: 'liked your post: "Reminder: The deadline for the Mid-term project..."',
    timestamp: '2023-10-24T08:30:00Z'
  },
  {
    id: 'notif3',
    author: { name: 'Admin', avatarUrl: 'https://picsum.photos/seed/admin1/40/40' },
    text: 'posted a new announcement: "Library closure this weekend."',
    timestamp: '2023-10-23T18:00:00Z'
  },
  {
    id: 'notif4',
    author: { name: 'Jane', avatarUrl: 'https://picsum.photos/seed/student3/40/40' },
    text: 'liked your post: "Great news! We have a guest lecture..."',
    timestamp: '2023-10-24T10:00:00Z'
  }
];

export const engagementData = mockPosts.map((post, index) => ({
  name: `Post ${index + 1}`,
  likes: post.reactions.likes,
  comments: post.reactions.comments.length,
}));

export const totalStats = {
    posts: mockPosts.length,
    reactions: mockPosts.reduce((acc, post) => acc + post.reactions.likes, 0),
    comments: mockPosts.reduce((acc, post) => acc + post.reactions.comments.length, 0),
}
