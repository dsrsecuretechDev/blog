import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface AuthorInfo {
  id: string;
  name: string;
  profile?: {
    avatarUrl?: string;
    bio?: string;
  };
}

export interface CategoryInfo {
  id: string;
  name: string;
  slug: string;
}

export interface TagInfo {
  id: string;
  name: string;
  slug: string;
}

export interface PostInfo {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage?: string;
  readingTime: number;
  viewCount: number;
  published: boolean;
  createdAt: string;
  author: AuthorInfo;
  categories: CategoryInfo[];
  tags: TagInfo[];
  _count?: {
    likes: number;
    comments: number;
  };
}

interface PostsState {
  items: PostInfo[];
  featuredPost: PostInfo | null;
  trendingItems: PostInfo[];
  currentPost: PostInfo | null;
  categories: CategoryInfo[];
  tags: TagInfo[];
  loading: boolean;
  error: string | null;
}

const initialState: PostsState = {
  items: [],
  featuredPost: null,
  trendingItems: [],
  currentPost: null,
  categories: [],
  tags: [],
  loading: false,
  error: null,
};

const postsSlice = createSlice({
  name: "posts",
  initialState,
  reducers: {
    setPosts(state, action: PayloadAction<PostInfo[]>) {
      state.items = action.payload;
      state.loading = false;
      state.error = null;
    },
    setFeaturedPost(state, action: PayloadAction<PostInfo | null>) {
      state.featuredPost = action.payload;
    },
    setTrendingPosts(state, action: PayloadAction<PostInfo[]>) {
      state.trendingItems = action.payload;
    },
    setCurrentPost(state, action: PayloadAction<PostInfo | null>) {
      state.currentPost = action.payload;
      state.loading = false;
    },
    setCategories(state, action: PayloadAction<CategoryInfo[]>) {
      state.categories = action.payload;
    },
    setTags(state, action: PayloadAction<TagInfo[]>) {
      state.tags = action.payload;
    },
    setPostsLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setPostsError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const {
  setPosts,
  setFeaturedPost,
  setTrendingPosts,
  setCurrentPost,
  setCategories,
  setTags,
  setPostsLoading,
  setPostsError,
} = postsSlice.actions;

export default postsSlice.reducer;
