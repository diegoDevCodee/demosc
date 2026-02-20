import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/posts-page').then((m) => m.PostsPage),
  },
];
