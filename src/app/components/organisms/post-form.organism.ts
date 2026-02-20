import { Component, input, output, model, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Post } from '../../services/post-store';
import { InputAtom } from '../atoms/input.atom';
import { ButtonAtom } from '../atoms/button.atom';

@Component({
  selector: 'app-post-form',
  standalone: true,
  imports: [InputAtom, ButtonAtom, FormsModule],
  template: `
    <div class="p-6 bg-slate-50 border border-slate-200 rounded-2xl">
      <h2 class="text-xl font-bold mb-4 text-slate-800">
        {{ editingPost() ? 'Editar Post' : 'Nuevo Post' }}
      </h2>

      <div class="space-y-4">
        <app-input label="Título" placeholder="Escribe el título..." [(value)]="title" />

        <div class="flex flex-col gap-1">
          <label class="text-sm font-semibold text-slate-700">Contenido</label>
          <textarea
            [(ngModel)]="body"
            placeholder="Escribe el contenido..."
            class="px-3 py-2 border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all min-h-[100px]"
          ></textarea>
        </div>

        <div class="flex gap-2">
          <app-button (clicked)="handleSubmit()" [disabled]="!title() || !body()">
            {{ editingPost() ? 'Actualizar' : 'Crear Post' }}
          </app-button>

          @if (editingPost()) {
            <app-button variant="secondary" (clicked)="cancel.emit()"> Cancelar </app-button>
          }
        </div>
      </div>
    </div>
  `,
})
export class PostFormOrganism {
  editingPost = input<Post | null>(null);

  save = output<Post>();
  cancel = output<void>();

  title = model<string>('');
  body = model<string>('');

  constructor() {
    // Sincronizar form con post en edición
    effect(() => {
      const post = this.editingPost();
      if (post) {
        this.title.set(post.title);
        this.body.set(post.body);
      } else {
        this.title.set('');
        this.body.set('');
      }
    });
  }

  handleSubmit() {
    const postData: Post = {
      id: this.editingPost()?.id,
      title: this.title(),
      body: this.body(),
      userId: 1,
    };
    this.save.emit(postData);
    this.title.set('');
    this.body.set('');
  }
}
