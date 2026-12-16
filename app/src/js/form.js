export function initContactForm(root) {
  const form = root.querySelector('#contact-form')
  if (!form) return

  const status = form.querySelector('.form-status')
  const fields = [...form.querySelectorAll('.form-col')]

  // label dims once the field has content
  fields.forEach((col) => {
    const input = col.querySelector('.field')
    const sync = () => col.classList.toggle('not-empty', input.value.trim().length > 0)
    input.addEventListener('input', sync)
    input.addEventListener('focusout', sync)
    sync()
  })

  const say = (msg, ok = false) => {
    status.textContent = msg
    status.classList.toggle('ok', ok)
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (form.querySelector('[name="tel"]').value) return // honeypot

    let valid = true
    fields.forEach((col) => {
      const input = col.querySelector('.field')
      const bad = input.required && (!input.value.trim() || (input.type === 'email' && !/^\S+@\S+\.\S+$/.test(input.value)))
      col.classList.toggle('invalid', bad)
      if (bad) valid = false
    })
    if (!valid) return say('Please fill in the highlighted fields.')

    const data = Object.fromEntries(new FormData(form).entries())
    delete data.tel
    const endpoint = form.dataset.endpoint

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error(String(res.status))
      form.reset()
      fields.forEach((c) => c.classList.remove('not-empty'))
      say('Thank you! Your message has been sent.', true)
    } catch {
      say('Something went wrong, please try again later or send an email.')
    }
  })
}
