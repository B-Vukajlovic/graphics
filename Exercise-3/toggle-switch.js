class ToggleSwitch extends HTMLElement {
constructor() {
  super()
  const shadow = this.attachShadow({ mode: 'open' })

  shadow.innerHTML = `
    <style>
      .switch {
        position: relative;
        display: inline-block;
        width: 40px;
        height: 20px;
      }

      input {
        opacity: 0;
        width: 0;
        height: 0;
      }

      .slider {
        position: absolute;
        cursor: pointer;
        top: 0; left: 0; right: 0; bottom: 0;
        background-color: #ccc;
        border-radius: 20px;
        transition: .2s;
      }

      .slider:before {
        content: "";
        position: absolute;
        height: 16px; width: 16px;
        left: 2px; bottom: 2px;
        background-color: white;
        transition: .2s;
        border-radius: 50%;
      }

      input:checked + .slider {
        background-color: #4ade80;
      }

      input:checked + .slider:before {
        transform: translateX(20px);
      }
    </style>
    <label class="switch">
      <input type="checkbox" />
      <span class="slider"></span>
    </label>
  `
  const checkbox = shadow.querySelector('input')
  checkbox.addEventListener('change', () => {
        this.dispatchEvent(new CustomEvent('toggle-change', {
          detail: { checked: checkbox.checked },
          bubbles: true,
          composed: true,
        }))
      })
    }
    get checked() {
      return this.shadowRoot.querySelector('input').checked
    }

    set checked(value) {
      this.shadowRoot.querySelector('input').checked = value
    }
}

customElements.define('toggle-switch', ToggleSwitch)
