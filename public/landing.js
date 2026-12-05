import { $, $$ } from './ui.js';

const examples = {
  work: {
    context: 'مكان داخلي · أجواء معتدلة',
    suggestion: 'بليزر بلون البرقوق مع قطعة عاجية وحذاء مريح بلون الشوكولاتة.',
    colors: ['#582a40', '#efe0c9', '#493129'],
    colorNames: 'البرقوق، العاجي، الشوكولاتة',
  },
  evening: {
    context: 'سهرة داخلية · إضاءة دافئة',
    suggestion: 'فستان خمري طويل، مع حقيبة بلون الشامبانيا ولمسة وردية للمكياج.',
    colors: ['#6b203d', '#ddbc91', '#bb7c8a'],
    colorNames: 'الخمري، الشامبانيا، الوردي',
  },
  outside: {
    context: 'مكان مفتوح · طقس بارد',
    suggestion: 'معطف بلون الطين فوق طبقة زيتونية، مع وشاح كريمي وحذاء ثابت.',
    colors: ['#a45741', '#586047', '#e7d7b8'],
    colorNames: 'الطيني، الزيتوني، الكريمي',
  },
};

const landing = $('#landing');
const swatches = $('#sample-colors', landing);
const sampleCopy = $('.demo-result > div', landing);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let changeMotion;
landing.addEventListener('change', (event) => {
  if (event.target.name !== 'sample-look') return;
  const example = examples[event.target.value];
  if (!example) return;
  $('#sample-context', landing).textContent = example.context;
  $('#sample-suggestion', landing).textContent = example.suggestion;
  swatches.setAttribute('aria-label', example.colorNames);
  $$('i', swatches).forEach((swatch, index) => swatch.style.setProperty('--sample-color', example.colors[index]));
  changeMotion?.cancel();
  if (!reducedMotion.matches) {
    changeMotion = sampleCopy.animate(
      [{ opacity: .65, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 230, easing: 'ease-out' },
    );
  }
});

$$('[data-auth-action]', landing).forEach((button) => {
  button.onclick = () => {
    window.dispatchEvent(new CustomEvent('sab-open-account', { detail: button.dataset.authAction }));
  };
});
