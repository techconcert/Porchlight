// Where the bars sit on each screen (R15 #232): the rules are in layout.css; this passes it the one size CSS cannot know.
import './layout.css';

/** `--above`: how far from the bottom the trays sit, clear of the toolbar however many rows it has. */
export function trackToolbar(): void {
  const tools = document.getElementById('tools')!;
  const set = () => document.documentElement.style.setProperty('--above', `${Math.round(innerHeight - tools.getBoundingClientRect().top + 8)}px`);
  new ResizeObserver(set).observe(tools);
  addEventListener('resize', set);
}
