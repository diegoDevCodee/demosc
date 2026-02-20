import { Component, input, output } from '@angular/core';
import { Post } from '../../services/post-store';
import { ButtonAtom } from '../atoms/button.atom';

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [ButtonAtom],
  template: `
    <div
      class="p-4 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-shadow"
    >
      <h3 class="text-lg font-bold text-slate-900 line-clamp-1">{{ post().title }}</h3>
      <p class="mt-2 text-slate-600 text-sm line-clamp-3">{{ post().body }}</p>

      <div class="mt-4 flex gap-2">
        <app-button variant="secondary" (clicked)="edit.emit(post())"> Editar </app-button>
        <app-button variant="danger" (clicked)="delete.emit(post().id!)"> Borrar </app-button>
      </div>
    </div>
  `,
})
export class PostCardMolecule {
  post = input.required<Post>();

  edit = output<Post>();
  delete = output<number>();
}
