import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-button',
  standalone: true,
  template: `
    <button
      [type]="type()"
      [disabled]="disabled()"
      (click)="clicked.emit($event)"
      class="px-4 py-2 rounded-lg font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
      [class]="variantClasses()"
    >
      <ng-content />
    </button>
  `,
  styles: [],
})
export class ButtonAtom {
  type = input<'button' | 'submit' | 'reset'>('button');
  variant = input<'primary' | 'secondary' | 'danger'>('primary');
  disabled = input<boolean>(false);

  clicked = output<MouseEvent>();

  variantClasses() {
    switch (this.variant()) {
      case 'secondary':
        return 'bg-slate-200 text-slate-800 hover:bg-slate-300';
      case 'danger':
        return 'bg-red-500 text-white hover:bg-red-600';
      default:
        return 'bg-blue-600 text-white hover:bg-blue-700';
    }
  }
}
