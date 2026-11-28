import logoImg from "./cortenex_logo.png";

export const Logo = ({ size = 32, className = "" }) => (
  <img
    src={logoImg}
    alt="Cortenex AI logo"
    width={size}
    height={size}
    className={`inline-block object-contain rounded-lg transition-transform duration-300 hover:scale-105 ${className}`}
    style={{ width: `${size}px`, height: `${size}px` }}
  />
);

export default Logo;
