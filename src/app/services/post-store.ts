// ─── IMPORTS ──────────────────────────────────────────────────
// HttpClient: Es el servicio de Angular para hacer peticiones HTTP (GET, POST, PUT, DELETE).
//             Es como el "cartero" que envía y recibe datos de una API.
import { HttpClient } from '@angular/common/http';

// inject: Permite inyectar dependencias sin usar el constructor. Es la forma moderna de Angular 21.
// Injectable: Decorador que marca esta clase como un "servicio" que Angular puede inyectar en otros componentes.
// signal: Crea una señal reactiva. Es como una "caja" que guarda un valor y avisa a Angular cuando cambia.
// WritableSignal: Es el TIPO de un signal que se puede leer Y escribir (set, update).
// computed: Crea una señal derivada. Su valor se calcula automáticamente a partir de otros signals.
import { inject, Injectable, signal, WritableSignal, computed } from '@angular/core';

// Observable: Es un "flujo de datos" de RxJS. No se ejecuta hasta que alguien se suscribe con .subscribe().
// tap: Operador que "espía" los datos que pasan por el flujo SIN modificarlos. Ideal para efectos secundarios.
// catchError: Operador que atrapa errores en el flujo para manejarlos de forma controlada.
import { catchError, Observable, tap } from 'rxjs';

// ─── INTERFACE ────────────────────────────────────────────────
// Definimos la "forma" que tiene un Post.
// Esto es un contrato: cualquier objeto de tipo Post DEBE tener estas propiedades.
// El "?" en id significa que es OPCIONAL (cuando creamos un post nuevo, aún no tiene id).
export interface Post {
  id?: number; // Identificador único (opcional porque al crear no lo tenemos aún)
  title: string; // Título del post
  body: string; // Contenido/cuerpo del post
  userId: number; // ID del usuario que creó el post
}

// @Injectable({ providedIn: 'root' })
// Este decorador hace DOS cosas:
// 1. Marca la clase como un servicio inyectable.
// 2. "providedIn: 'root'" significa que Angular crea UNA SOLA instancia (Singleton)
//    disponible en TODA la aplicación. No necesitas agregarlo a ningún módulo.
@Injectable({
  providedIn: 'root',
})
export class PostService {
  //*╔═══════════════════════════════════════════════════╗
  //*║ CONSTANTES - Mensajes de notificación             ║
  //*╚═══════════════════════════════════════════════════╝
  // "as const" hace que TypeScript trate estos valores como LITERALES inmutables.
  // Es decir, no puedes cambiarlos después. Esto da seguridad de tipos.
  private readonly MESSAGES = {
    create: {
      success: '✅ Post creado exitosamente',
      error: '❌ Error al crear el post',
    },
    update: {
      success: '✅ Post actualizado exitosamente',
      error: '❌ Error al actualizar el post',
    },
    delete: {
      success: '✅ Post eliminado exitosamente',
      error: '❌ Error al eliminar el post',
    },
    fetch: {
      error: '❌ Error al cargar los posts',
    },
  } as const;

  //*╔═══════════════════════════════════════════════════╗
  //*║ DEPENDENCIAS                                      ║
  //*╚═══════════════════════════════════════════════════╝
  // inject(HttpClient) es la forma MODERNA de inyectar dependencias en Angular 21.
  // Es equivalente a poner "constructor(private _http: HttpClient)" pero más limpio.
  // "private" significa que solo se puede usar DENTRO de esta clase.
  private _http = inject(HttpClient);

  //*╔═══════════════════════════════════════════════════╗
  //*║ PROPIEDADES PRIVADAS (Signals = Estado)           ║
  //*╚═══════════════════════════════════════════════════╝
  // Estos signals son PRIVADOS (prefijo "_") porque no queremos que cualquier
  // componente los modifique directamente. Solo el servicio debe escribir en ellos.

  // URL de la API de JSONPlaceholder (una API falsa gratuita para practicar)
  private _apiUrl = 'https://jsonplaceholder.typicode.com/posts';

  // signal<Post[]>([]) → Crea un signal que guarda un ARRAY de Posts.
  // El valor inicial es un array vacío [].
  // WritableSignal<Post[]> → Es el tipo explícito. "Writable" = se puede escribir (set/update).
  private _posts: WritableSignal<Post[]> = signal<Post[]>([]);

  // Signal para el post que estamos editando. Puede ser un Post o null (si no estamos editando nada).
  private _selectedPost: WritableSignal<Post | null> = signal<Post | null>(null);

  // Signal booleano para saber si hay una petición en curso (true = cargando, false = listo).
  private _loading: WritableSignal<boolean> = signal<boolean>(false);

  // Signal para mensajes de error. Es string cuando hay error, null cuando todo está bien.
  private _error: WritableSignal<string | null> = signal<string | null>(null);

  //*╔═══════════════════════════════════════════════════╗
  //*║ GETTERS - Exponer signals de forma controlada     ║
  //*╚═══════════════════════════════════════════════════╝
  // Los getters permiten que los COMPONENTES accedan a los signals.
  // Es un patrón para tener una "puerta controlada" al estado.
  //
  // ¿Por qué no hacerlos públicos directamente?
  // Porque así CENTRALIZAMOS el acceso. Si mañana queremos cambiar
  // la implementación interna, solo tocamos el servicio, no todos los componentes.
  //
  // En el HTML del componente se usan así: postService.posts$()
  // El "$" al final es una CONVENCIÓN para indicar que es reactivo.

  /** Retorna el signal de la lista de posts */
  get posts$(): WritableSignal<Post[]> {
    return this._posts;
  }

  /** Retorna el signal del post seleccionado para editar */
  get selectedPost$(): WritableSignal<Post | null> {
    return this._selectedPost;
  }

  /** Retorna el signal de estado de carga */
  get loading$(): WritableSignal<boolean> {
    return this._loading;
  }

  /** Retorna el signal de error */
  get error$(): WritableSignal<string | null> {
    return this._error;
  }

  //*╔═══════════════════════════════════════════════════╗
  //*║ COMPUTED SIGNALS - Valores derivados              ║
  //*╚═══════════════════════════════════════════════════╝
  // computed() crea un signal que se RECALCULA AUTOMÁTICAMENTE
  // cada vez que los signals de los que depende cambian.
  //
  // Ejemplo: si se agrega un post, totalPosts se recalcula solo.
  // NO necesitas llamar nada, Angular lo hace por ti.

  /** Cuenta cuántos posts hay. Se actualiza automáticamente. */
  totalPosts = computed(() => this._posts().length);
  //                          ↑ this._posts() ← lee el signal. Cada vez que cambie, se recalcula.

  /** Retorna true si hay al menos un post. Se actualiza automáticamente. */
  hasPosts = computed(() => this._posts().length > 0);

  //*╔═══════════════════════════════════════════════════╗
  //*║ MÉTODOS PÚBLICOS (CRUD)                           ║
  //*╚═══════════════════════════════════════════════════╝
  //
  // CRUD = Create, Read, Update, Delete
  //
  // PATRÓN IMPORTANTE: Cada método...
  //   1. Activa el loading (loading = true)
  //   2. Hace la petición HTTP (GET, POST, PUT, DELETE)
  //   3. Usa .pipe() para "encadenar" operadores de RxJS
  //   4. Dentro de tap() actualiza los signals con la respuesta
  //   5. Retorna el Observable para que el componente se suscriba
  //
  // ⚠️ CLAVE: El Observable NO se ejecuta hasta que el componente
  //           llame .subscribe(). Es como una receta: no cocina hasta que la sigues.

  // ─── READ (Leer) ──────────────────────────────────────────
  /**
   * Obtiene todos los posts de la API.
   *
   * Flujo:
   * 1. Ponemos loading en true y limpiamos errores
   * 2. Hacemos GET a la API
   * 3. Con tap() guardamos los datos en el signal _posts
   * 4. Retornamos el Observable (el componente debe hacer .subscribe())
   */
  getAll(): Observable<Post[]> {
    // Paso 1: Indicamos que estamos cargando y limpiamos errores previos
    this._loading.set(true);
    this._error.set(null);

    // Paso 2: this._http.get() hace una petición GET a la URL.
    //         <Post[]> le dice a TypeScript que la respuesta es un array de Posts.
    return this._http.get<Post[]>(this._apiUrl).pipe(
      // Paso 3: .pipe() permite encadenar operadores de RxJS.
      //         Es como una "tubería" por donde pasan los datos.

      // tap() "espía" los datos sin modificarlos.
      // Tiene dos callbacks: next (éxito) y error (fallo).
      tap({
        next: (response) => {
          // "response" es el array de Posts que devolvió la API.
          // .set() REEMPLAZA el valor actual del signal con uno nuevo.
          // .slice(0, 10) toma solo los primeros 10 posts (para no llenar la pantalla).
          this._posts.set(response);
          this._loading.set(false); // Ya terminó de cargar
        },
        error: () => {
          // Si la petición falla, guardamos el mensaje de error en el signal.
          this._error.set(this.MESSAGES.fetch.error);
          this._loading.set(false);
        },
      }),

      // catchError atrapa el error y lo "relanza" para que el componente
      // también pueda manejarlo si lo necesita.
      catchError((error) => {
        throw error;
      }),
    );
    // ⚠️ NOTA: Este return devuelve el Observable. NADA se ejecuta aún.
    //          Solo cuando el componente haga .subscribe() se dispara el GET.
  }

  // ─── CREATE (Crear) ──────────────────────────────────────
  /**
   * Crea un nuevo post enviando los datos a la API.
   *
   * Flujo:
   * 1. Hacemos POST con los datos del nuevo post
   * 2. La API devuelve el post creado (con un ID asignado)
   * 3. Con update() lo agregamos AL INICIO del array existente
   */
  create(post: Post): Observable<Post> {
    this._loading.set(true);

    // this._http.post() envía los datos del post a la API mediante HTTP POST.
    // El primer argumento es la URL, el segundo es el BODY (los datos que enviamos).
    return this._http.post<Post>(this._apiUrl, post).pipe(
      tap({
        next: (response) => {
          // "response" es el post que la API creó (con su nuevo id).

          // .update() es diferente a .set():
          //   - .set(valor) → REEMPLAZA todo el valor
          //   - .update(fn) → Recibe el valor ACTUAL y retorna el NUEVO valor
          //
          // Aquí: [response, ...currentPosts] crea un nuevo array que tiene:
          //   - response: el nuevo post AL INICIO
          //   - ...currentPosts: todos los posts anteriores después (spread operator)
          this._posts.update((currentPosts) => [response, ...currentPosts]);
          this._loading.set(false);
          console.log(this.MESSAGES.create.success);
        },
        error: () => {
          this._error.set(this.MESSAGES.create.error);
          this._loading.set(false);
        },
      }),
      catchError((error) => {
        throw error;
      }),
    );
  }

  // ─── UPDATE (Actualizar) ──────────────────────────────────
  /**
   * Actualiza un post existente.
   *
   * Flujo:
   * 1. Hacemos PUT con los datos actualizados
   * 2. La API devuelve el post actualizado
   * 3. Con update() + map() reemplazamos SOLO el post editado en el array
   */
  update(id: number, post: Post): Observable<Post> {
    this._loading.set(true);

    // HTTP PUT reemplaza COMPLETAMENTE el recurso en el servidor.
    // La URL incluye el ID: /posts/5 → actualiza el post con id 5.
    return this._http.put<Post>(`${this._apiUrl}/${id}`, post).pipe(
      tap({
        next: (response) => {
          // .update() + .map() es el patrón para actualizar UN elemento dentro de un array:
          //
          // .map() recorre CADA item del array:
          //   - Si el item.id coincide con el id que editamos → lo reemplazamos con la respuesta
          //   - Si NO coincide → lo dejamos igual (return item sin cambios)
          //
          // { ...response, id } es un "spread" que copia toda la respuesta y le ASEGURA el id correcto.
          // (JSONPlaceholder a veces no devuelve bien el id en el PUT)
          this._posts.update((currentPosts) =>
            currentPosts.map((item) => (item.id === id ? { ...response, id } : item)),
          );

          // Limpiamos el post seleccionado porque ya terminamos de editar
          this._selectedPost.set(null);
          this._loading.set(false);
          console.log(this.MESSAGES.update.success);
        },
        error: () => {
          this._error.set(this.MESSAGES.update.error);
          this._loading.set(false);
        },
      }),
      catchError((error) => {
        throw error;
      }),
    );
  }

  // ─── DELETE (Eliminar) ──────────────────────────────────
  /**
   * Elimina un post por su ID.
   *
   * Flujo:
   * 1. Hacemos DELETE a la API
   * 2. La API confirma la eliminación
   * 3. Con update() + filter() removemos el post del array local
   */
  delete(id: number): Observable<object> {
    this._loading.set(true);

    // HTTP DELETE elimina el recurso. La URL incluye el ID del post a borrar.
    return this._http.delete(`${this._apiUrl}/${id}`).pipe(
      tap({
        next: () => {
          // .update() + .filter() es el patrón para REMOVER un elemento de un array:
          //
          // .filter() crea un NUEVO array que solo incluye los items que cumplen la condición:
          //   - item.id !== id → "incluye todos los posts EXCEPTO el que tiene este id"
          //
          // Es como decir: "quédate con todos menos el que borré"
          this._posts.update((currentPosts) => currentPosts.filter((item) => item.id !== id));
          this._loading.set(false);
          console.log(this.MESSAGES.delete.success);
        },
        error: () => {
          this._error.set(this.MESSAGES.delete.error);
          this._loading.set(false);
        },
      }),
      catchError((error) => {
        throw error;
      }),
    );
  }
}
