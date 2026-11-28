import { Link } from "react-router-dom";
import { ShoppingBasket } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-border/40 bg-background">
    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
      <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
        <ShoppingBasket className="h-4 w-4 text-brand" />
        BU_Basket
        <span className="font-normal text-muted-foreground">© {new Date().getFullYear()}</span>
      </Link>
      <nav className="flex items-center gap-4">
        <Link to="/cab" className="hover:text-foreground">Cab Pool</Link>
        <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
      </nav>
    </div>
  </footer>
);

export default Footer;
