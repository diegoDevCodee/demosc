import { Component, inject, OnInit } from '@angular/core';
import { PostService, Post } from '../services/post-store';
import { PostCardMolecule } from '../components/molecules/post-card.molecule';
import { PostFormOrganism } from '../components/organisms/post-form.organism';

@Component({
  selector: 'app-posts-page',
  imports: [PostCardMolecule, PostFormOrganism],
  templateUrl: './post-page.html',
})
export class PostsPage implements OnInit {
  postService = inject(PostService);

  //*╔═══════════════════════════════════════════════════╗
  //*║ lifecycle hooks                                   ║
  //*╚═══════════════════════════════════════════════════╝
  ngOnInit(): void {
    // Nos suscribimos al Observable para disparar la llamada HTTP.
    // El tap() dentro del servicio se encarga de actualizar los Signals.
    this.postService.getAll().subscribe();
  }

  //*╔═══════════════════════════════════════════════════╗
  //*║ event handlers                                    ║
  //*╚═══════════════════════════════════════════════════╝

  /**
   * Maneja tanto crear como actualizar.
   * Se suscribe al Observable correspondiente.
   */
  handleSave(post: Post): void {
    if (post.id) {
      // UPDATE: el post tiene ID → es edición
      this.postService.update(post.id, post).subscribe();
    } else {
      // CREATE: no tiene ID → es creación
      this.postService.create(post).subscribe();
    }
  }

  /**
   * Maneja la eliminación de un post.
   */
  handleDelete(id: number): void {
    this.postService.delete(id).subscribe();
  }
}
