import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { mount } from '@vue/test-utils';
import TransactionView from '@/views/transaction/TransactionView.vue';
import { createTestingPinia } from '@pinia/testing';
import TransactionRepository from '@/repositories/TransactionRepository';
import CategoryRepository from '@/repositories/CategoryRepository';
import TagRepository from '@/repositories/TagRepository';

vi.mock('@/repositories/TransactionRepository', () => ({
  default: {
    index: vi.fn(),
    show: vi.fn(),
    destroy: vi.fn(),
    update: vi.fn(),
    findSuggestions: vi.fn()
  }
}));

vi.mock('@/repositories/CategoryRepository', () => ({
  default: {
    all: vi.fn()
  }
}));

vi.mock('@/repositories/TagRepository', () => ({
  default: {
    index: vi.fn()
  }
}));

vi.mock('sweetalert2', () => ({
  default: {
    fire: vi.fn()
  }
}));

vi.mock('vue-toastification', () => ({
  useToast: vi.fn(() => ({
    success: vi.fn(),
    error: vi.fn()
  }))
}));

describe('TransactionView.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Simulate API responses needed on init (category repository and transaction index due to watch immediate)
    (TransactionRepository.index as Mock).mockResolvedValue({ data: { data: [] } });
    (CategoryRepository.all as Mock).mockResolvedValue({ data: [] });
    // Without this the tag call resolves to undefined, the composable throws while
    // reading `.data`, and the failure only shows up as console noise.
    (TagRepository.index as Mock).mockResolvedValue({ data: [] });
  });

  it('renders buttons correctly and calls Repositories on mount', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div />' } }]
    });

    const wrapper = mount(TransactionView, {
      global: {
        plugins: [createTestingPinia({ createSpy: vi.fn }), router],
        stubs: {
          'Table': true,
          'FilterTransaction': true,
          'TransactionModal': true,
          'v-icon': true,
          'v-select': true
        },
        directives: {
          lazy: {},
          tooltip: {}
        }
      }
    });

    // Wait for internal async resolution
    await new Promise(r => setTimeout(r, 0));
    
    // Assert which actions the view offers, not the order they render in.
    const buttonLabels = wrapper.findAll('button').map((button) => button.text());
    expect(wrapper.find('button[aria-label="Mostrar filtros"]').exists()).toBe(true);
    expect(buttonLabels).toContain('Nueva');

    // The SUGERENCIAS button was removed with the endpoint behind it. That endpoint
    // dispatched a job which crashed on the first row it tried to write — the column it
    // set lives on `transaction_yapes`, not `transactions` — so the toast promising a
    // search was the only thing that ever happened.
    expect(buttonLabels).not.toContain('SUGERENCIAS');


    // On Mount it should have asked for category data
    expect(CategoryRepository.all).toHaveBeenCalled();
  });
});
