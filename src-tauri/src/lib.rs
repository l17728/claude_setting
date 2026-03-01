//! Claude Config Manager - Tauri Application
//!
//! A desktop application for managing Claude configuration files.

use log::info;
use std::fs;
use tauri::Manager;

mod config_manager;

pub use config_manager::{get_default_claude_directory, load_app_config, save_app_config, AppConfig, ConfigFile, ConfigManager};

/// Initialize logging for the application
pub fn init_logging() {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("info"))
        .init();
    info!("Logging initialized");
}

/// Get the path to the application configuration file
fn get_app_config_path(app: &tauri::AppHandle) -> std::path::PathBuf {
    let app_dir = app.path().app_config_dir().expect("Failed to get config directory");
    fs::create_dir_all(&app_dir).ok();
    app_dir.join("app_config.json")
}

/// Get or create a ConfigManager based on the current app configuration
fn get_config_manager(app: &tauri::AppHandle) -> ConfigManager {
    let config_path = get_app_config_path(app);
    let config = load_app_config(&config_path).unwrap_or_default();

    let claude_dir = config.claude_directory.unwrap_or_else(|| {
        get_default_claude_directory().unwrap_or_else(|| ".claude".to_string())
    });

    ConfigManager::new(std::path::PathBuf::from(claude_dir))
}

// ===== Tauri Commands =====
// These are thin wrappers around the ConfigManager methods

#[tauri::command]
fn get_current_directory(app: tauri::AppHandle) -> String {
    let config_path = get_app_config_path(&app);
    let config = load_app_config(&config_path).unwrap_or_default();

    config.claude_directory.unwrap_or_else(|| {
        get_default_claude_directory().unwrap_or_else(|| ".claude".to_string())
    })
}

#[tauri::command]
fn select_claude_directory(app: tauri::AppHandle) -> Result<Option<String>, String> {
    // This will be handled by the dialog plugin on the frontend
    // For now, return the current directory
    let config_path = get_app_config_path(&app);
    let config = load_app_config(&config_path).unwrap_or_default();
    Ok(config.claude_directory)
}

#[tauri::command]
fn set_claude_directory(app: tauri::AppHandle, directory: String) -> Result<(), String> {
    let config_path = get_app_config_path(&app);
    let mut config = load_app_config(&config_path).unwrap_or_default();
    config.claude_directory = Some(directory);
    save_app_config(&config_path, &config)
}

#[tauri::command]
fn load_configs(app: tauri::AppHandle) -> Result<Vec<ConfigFile>, String> {
    let manager = get_config_manager(&app);
    manager.load_configs()
}

#[tauri::command]
fn save_config(app: tauri::AppHandle, path: String, content: serde_json::Value) -> Result<(), String> {
    let manager = get_config_manager(&app);
    manager.save_config(&path, &content)
}

#[tauri::command]
fn create_config(app: tauri::AppHandle, name: String, content: serde_json::Value) -> Result<ConfigFile, String> {
    let manager = get_config_manager(&app);
    manager.create_config(&name, content)
}

#[tauri::command]
fn delete_config(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let manager = get_config_manager(&app);
    manager.delete_config(&path)
}

#[tauri::command]
fn load_config_by_path(path: String) -> Result<ConfigFile, String> {
    let manager = ConfigManager::new(std::path::PathBuf::from("."));
    manager.load_config_by_path(&path)
}

pub fn run() {
    init_logging();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            get_current_directory,
            select_claude_directory,
            set_claude_directory,
            load_configs,
            save_config,
            create_config,
            delete_config,
            load_config_by_path,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}