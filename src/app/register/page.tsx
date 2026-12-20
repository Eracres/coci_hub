import { AuthEditorialShell } from "@/components/auth/auth-editorial-shell";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <AuthEditorialShell
      artwork="herbs-and-garden"
      title="Crea tu cuenta"
      description="Tu propio rincón para guardar recetas y compartirlas con la comunidad."
      storyTitle="Cada receta tiene una historia."
      storyDescription="Conserva las recetas de siempre, descubre nuevos sabores y comparte tu manera de cocinar."
    >
      <RegisterForm />
    </AuthEditorialShell>
  );
}
