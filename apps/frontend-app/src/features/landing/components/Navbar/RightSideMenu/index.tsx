"use client";

import { useEffect, useState } from "react";
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
} from "react";
import { Toolbar, IconButton, Box } from "@mui/material";
import {
  Menu as MenuIcon,
  Home as HomeIcon,
  Info as InfoIcon,
  Close as CloseIcon,
  HelpOutlineOutlined,
  Contacts,
  LocalAtm,
} from "@mui/icons-material";
import { LandingAuthButtons } from "@/features/landing/components/LandingAuthButtons";

import "./BottomSheetMenu.css";

export const RightSideMenu = () => {
  const [open, setOpen] = useState(false);

  const toggleMenu = (isOpen: boolean) => (
    event: ReactKeyboardEvent | ReactMouseEvent
  ) => {
    if ("key" in event && (event.key === "Tab" || event.key === "Shift")) {
      return;
    }
    setOpen(isOpen);
  };

  const menuItems = [
    { text: "Inicio", icon: <HomeIcon />, ancla: "#inicio" },
    { text: "Conóceme", icon: <InfoIcon />, ancla: "#conoceme-section" },
    { text: "Planes", icon: <LocalAtm />, ancla: "#planes" },
    { text: "Preguntas Frecuentes", icon: <HelpOutlineOutlined />, ancla: "#preguntas-frecuentes" },
    { text: "Contacto", icon: <Contacts />, ancla: "#contacto" },
  ];

  // Bloquear scroll del body mientras el bottom sheet está abierto
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <Box sx={{ display: "flex" }}>
      <Toolbar>
        <IconButton
          edge="end"
          color="inherit"
          aria-label="Abrir menú de navegación"
          aria-expanded={open}
          onClick={toggleMenu(true)}
          sx={{
            ml: 2,
            minWidth: 44,
            minHeight: 44,
            "&:focus-visible": {
              outline: "2px solid var(--brand-gold-soft)",
              outlineOffset: 2,
            },
          }}
        >
          <MenuIcon sx={{ width: "50px", height: "50px", color: "var(--brand-gold-soft)" }} />
        </IconButton>
      </Toolbar>

      {open && (
        <>
          <div
            className={`navbar-bottom-sheet__backdrop ${
              open ? "navbar-bottom-sheet__backdrop--open" : ""
            }`}
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <section
            className={`navbar-bottom-sheet__panel ${
              open ? "navbar-bottom-sheet__panel--open" : ""
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
          >
            <header className="navbar-bottom-sheet__header">
              <h2 className="navbar-bottom-sheet__title">Menú</h2>
              <button
                type="button"
                className="navbar-bottom-sheet__close"
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú"
              >
                <CloseIcon sx={{ width: 24, height: 24 }} />
              </button>
            </header>
            <ul className="navbar-bottom-sheet__list">
              {menuItems.map((item, index) => (
                <li key={item.text} className="navbar-bottom-sheet__list-item">
                  <a
                    href={item.ancla}
                    className="navbar-bottom-sheet__item"
                    onClick={() => setOpen(false)}
                    style={{ "--item-delay": `${index * 60 + 80}ms` } as CSSProperties }
                  >
                    <span className="navbar-bottom-sheet__item-icon">
                      {item.icon}
                    </span>
                    <span className="navbar-bottom-sheet__item-label">{item.text}</span>
                  </a>
                </li>
              ))}
            </ul>
            <LandingAuthButtons variant="drawer" onNavigate={() => setOpen(false)} />
          </section>
        </>
      )}
    </Box>
  );
};
