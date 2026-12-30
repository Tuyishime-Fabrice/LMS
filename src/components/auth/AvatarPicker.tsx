const avatars = [
  "1.webp", "2.webp", "3.webp", "4 (1).webp", "5.webp", "6.webp", "7.webp", "8.webp", "9.webp", "10.webp",
  "woman.webp", "hacker.webp", "3d-rendering-zoom-call-avatar.webp", "androgynous-avatar-non-binary-queer-person.webp",
].map((file) => `/images/avators/${file}`);

export function AvatarPicker({ value, onChange }: { value: string; onChange: (avatar: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold text-forest">Choose your avatar<span className="text-destructive" aria-hidden> *</span></legend>
      <div className="grid grid-cols-5 gap-3 sm:grid-cols-7">
        {avatars.map((avatar, index) => (
          <label key={avatar} className="cursor-pointer">
            <input type="radio" name="avatar" className="peer sr-only" checked={value === avatar} onChange={() => onChange(avatar)} />
            <img
              src={avatar}
              alt={`Avatar ${index + 1}`}
              className="aspect-square w-full rounded-xl border-2 border-transparent bg-leaf object-cover transition-[border-color,box-shadow] hover:border-eucalyptus peer-checked:border-forest peer-checked:shadow-[0_0_0_3px_hsl(var(--lime))] peer-focus-visible:border-forest"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
