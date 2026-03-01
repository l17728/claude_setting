//! Configuration Manager Module
//!
//! This module contains the core business logic for managing Claude configuration files.
//! It is designed to be testable by separating file system operations from Tauri command handlers.

use log::{debug, error, info, warn};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// Represents a Claude configuration file
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ConfigFile {
    pub name: String,
    pub path: String,
    pub content: serde_json::Value,
}

/// Application-level configuration (stored in app config directory)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub claude_directory: Option<String>,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            claude_directory: get_default_claude_directory(),
        }
    }
}

/// Core configuration manager that handles all file operations
pub struct ConfigManager {
    claude_directory: PathBuf,
}

impl ConfigManager {
    /// Create a new ConfigManager with the specified Claude directory
    pub fn new(claude_directory: PathBuf) -> Self {
        debug!("Creating ConfigManager with directory: {:?}", claude_directory);
        Self { claude_directory }
    }

    /// Get the Claude directory path
    pub fn claude_directory(&self) -> &Path {
        &self.claude_directory
    }

    /// Set a new Claude directory
    pub fn set_claude_directory(&mut self, path: PathBuf) {
        info!("Setting Claude directory to: {:?}", path);
        self.claude_directory = path;
    }

    /// Load all configuration files from the Claude directory
    ///
    /// # Errors
    ///
    /// Returns an error if the directory doesn't exist or cannot be read.
    pub fn load_configs(&self) -> Result<Vec<ConfigFile>, String> {
        info!("Loading configs from: {:?}", self.claude_directory);

        if !self.claude_directory.exists() {
            error!("Claude directory does not exist: {:?}", self.claude_directory);
            return Err(format!(
                "Claude directory does not exist: {}",
                self.claude_directory.display()
            ));
        }

        let mut configs = Vec::new();

        let entries = fs::read_dir(&self.claude_directory)
            .map_err(|e| {
                error!("Failed to read directory: {}", e);
                format!("Failed to read directory: {}", e)
            })?;

        for entry in entries {
            let entry = entry.map_err(|e| {
                error!("Failed to read directory entry: {}", e);
                format!("Failed to read directory entry: {}", e)
            })?;
            let path = entry.path();

            if let Some(file_name) = path.file_name() {
                let file_name_str = file_name.to_string_lossy();

                // Include .json files and files starting with "settings"
                let is_json = path.extension().map(|e| e == "json").unwrap_or(false);
                let is_settings = file_name_str.starts_with("settings.");

                if is_json || is_settings {
                    debug!("Processing file: {:?}", path);
                    match fs::read_to_string(&path) {
                        Ok(content) => {
                            match serde_json::from_str(&content) {
                                Ok(json_content) => {
                                    configs.push(ConfigFile {
                                        name: file_name_str.to_string(),
                                        path: path.to_string_lossy().to_string(),
                                        content: json_content,
                                    });
                                    debug!("Successfully loaded: {}", file_name_str);
                                }
                                Err(e) => {
                                    warn!("Skipping invalid JSON in {}: {}", file_name_str, e);
                                }
                            }
                        }
                        Err(e) => {
                            warn!("Failed to read file {}: {}", file_name_str, e);
                        }
                    }
                }
            }
        }

        info!("Loaded {} configuration files", configs.len());
        Ok(configs)
    }

    /// Save content to a configuration file
    ///
    /// # Security
    ///
    /// This method validates that the target path is within the Claude directory
    /// to prevent path traversal attacks.
    ///
    /// # Errors
    ///
    /// Returns an error if:
    /// - The path is outside the Claude directory
    /// - The file cannot be written
    pub fn save_config(
        &self,
        path: &str,
        content: &serde_json::Value,
    ) -> Result<(), String> {
        info!("Saving config to: {}", path);
        debug!("Content: {:?}", content);

        let target_path = PathBuf::from(path);

        // Security check: ensure path is within claude directory
        self.validate_path_within_directory(&target_path)?;

        let json_content = serde_json::to_string_pretty(content)
            .map_err(|e| {
                error!("Failed to serialize JSON: {}", e);
                format!("Failed to serialize JSON: {}", e)
            })?;

        fs::write(path, json_content).map_err(|e| {
            error!("Failed to write file: {}", e);
            format!("Failed to write file: {}", e)
        })?;

        info!("Successfully saved: {}", path);
        Ok(())
    }

    /// Create a new configuration file
    ///
    /// # Errors
    ///
    /// Returns an error if:
    /// - A file with the same name already exists
    /// - The file cannot be created
    pub fn create_config(
        &self,
        name: &str,
        content: serde_json::Value,
    ) -> Result<ConfigFile, String> {
        info!("Creating config: {}", name);

        // Ensure directory exists
        if !self.claude_directory.exists() {
            debug!("Creating directory: {:?}", self.claude_directory);
            fs::create_dir_all(&self.claude_directory).map_err(|e| {
                error!("Failed to create directory: {}", e);
                format!("Failed to create directory: {}", e)
            })?;
        }

        // Ensure the name has .json extension
        let file_name = if name.ends_with(".json") {
            name.to_string()
        } else {
            format!("{}.json", name)
        };

        let file_path = self.claude_directory.join(&file_name);
        debug!("Full file path: {:?}", file_path);

        // Check if file already exists
        if file_path.exists() {
            warn!("File already exists: {}", file_name);
            return Err(format!("File already exists: {}", file_name));
        }

        let json_content = serde_json::to_string_pretty(&content)
            .map_err(|e| {
                error!("Failed to serialize JSON: {}", e);
                format!("Failed to serialize JSON: {}", e)
            })?;

        fs::write(&file_path, json_content).map_err(|e| {
            error!("Failed to write file: {}", e);
            format!("Failed to write file: {}", e)
        })?;

        info!("Successfully created: {}", file_name);
        Ok(ConfigFile {
            name: file_name,
            path: file_path.to_string_lossy().to_string(),
            content,
        })
    }

    /// Delete a configuration file
    ///
    /// # Security
    ///
    /// This method validates that the target path is within the Claude directory
    /// to prevent path traversal attacks.
    ///
    /// # Errors
    ///
    /// Returns an error if:
    /// - The path is outside the Claude directory
    /// - The file cannot be deleted
    pub fn delete_config(&self, path: &str) -> Result<(), String> {
        info!("Deleting config: {}", path);

        let target_path = PathBuf::from(path);

        // Security check: ensure path is within claude directory
        self.validate_path_within_directory(&target_path)?;

        fs::remove_file(path).map_err(|e| {
            error!("Failed to delete file: {}", e);
            format!("Failed to delete file: {}", e)
        })?;

        info!("Successfully deleted: {}", path);
        Ok(())
    }

    /// Load a single configuration file by path
    ///
    /// # Errors
    ///
    /// Returns an error if the file doesn't exist or cannot be parsed.
    pub fn load_config_by_path(&self, path: &str) -> Result<ConfigFile, String> {
        debug!("Loading config by path: {}", path);

        let path_buf = PathBuf::from(path);

        if !path_buf.exists() {
            error!("File does not exist: {}", path);
            return Err(format!("File does not exist: {}", path));
        }

        let name = path_buf
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_else(|| path.to_string());

        let content = fs::read_to_string(&path_buf)
            .map_err(|e| {
                error!("Failed to read file: {}", e);
                format!("Failed to read file: {}", e)
            })?;

        let json_content: serde_json::Value = serde_json::from_str(&content)
            .map_err(|e| {
                error!("Failed to parse JSON: {}", e);
                format!("Failed to parse JSON: {}", e)
            })?;

        debug!("Successfully loaded: {}", name);
        Ok(ConfigFile {
            name,
            path: path.to_string(),
            content: json_content,
        })
    }

    /// Validate that a path is within the Claude directory
    ///
    /// # Security
    ///
    /// This is a critical security check to prevent path traversal attacks.
    fn validate_path_within_directory(&self, target_path: &Path) -> Result<(), String> {
        let claude_path = self
            .claude_directory
            .canonicalize()
            .unwrap_or_else(|_| self.claude_directory.clone());

        if let Ok(canonical_target) = target_path.canonicalize() {
            if !canonical_target.starts_with(&claude_path) {
                error!(
                    "Path traversal attempt detected: {:?} is not within {:?}",
                    canonical_target, claude_path
                );
                return Err("Invalid path: outside of claude directory".to_string());
            }
        }

        Ok(())
    }
}

/// Get the default Claude directory path
///
/// Returns the first existing directory in this order:
/// 1. ~/.claude (in home directory)
/// 2. ./.claude (in current directory)
/// 3. ~/.claude (as default even if it doesn't exist)
pub fn get_default_claude_directory() -> Option<String> {
    debug!("Getting default Claude directory");

    let home = dirs::home_dir()?;

    // Check for .claude in home directory
    let home_claude = home.join(".claude");
    if home_claude.exists() {
        debug!("Found existing .claude in home directory");
        return home_claude.to_str().map(|s| s.to_string());
    }

    // Check current directory
    if let Ok(current) = std::env::current_dir() {
        let current_claude = current.join(".claude");
        if current_claude.exists() {
            debug!("Found existing .claude in current directory");
            return current_claude.to_str().map(|s| s.to_string());
        }
    }

    // Default to home directory even if doesn't exist
    debug!("Using default home .claude directory (may not exist)");
    home_claude.to_str().map(|s| s.to_string())
}

/// Load application configuration from a file
pub fn load_app_config(config_path: &Path) -> Result<AppConfig, String> {
    debug!("Loading app config from: {:?}", config_path);

    if config_path.exists() {
        match fs::read_to_string(config_path) {
            Ok(content) => {
                match serde_json::from_str(&content) {
                    Ok(config) => {
                        debug!("Successfully loaded app config");
                        Ok(config)
                    }
                    Err(e) => {
                        warn!("Failed to parse app config, using default: {}", e);
                        Ok(AppConfig::default())
                    }
                }
            }
            Err(e) => {
                warn!("Failed to read app config, using default: {}", e);
                Ok(AppConfig::default())
            }
        }
    } else {
        debug!("App config file not found, using default");
        Ok(AppConfig::default())
    }
}

/// Save application configuration to a file
pub fn save_app_config(config_path: &Path, config: &AppConfig) -> Result<(), String> {
    debug!("Saving app config to: {:?}", config_path);

    // Ensure parent directory exists
    if let Some(parent) = config_path.parent() {
        fs::create_dir_all(parent).map_err(|e| {
            error!("Failed to create config directory: {}", e);
            format!("Failed to create config directory: {}", e)
        })?;
    }

    let content = serde_json::to_string_pretty(config)
        .map_err(|e| {
            error!("Failed to serialize app config: {}", e);
            format!("Failed to serialize app config: {}", e)
        })?;

    fs::write(config_path, content).map_err(|e| {
        error!("Failed to write app config: {}", e);
        format!("Failed to write app config: {}", e)
    })?;

    debug!("Successfully saved app config");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::TempDir;

    /// Helper to create a test ConfigManager with a temporary directory
    fn create_test_manager() -> (ConfigManager, TempDir) {
        let temp_dir = TempDir::new().expect("Failed to create temp dir");
        let manager = ConfigManager::new(temp_dir.path().to_path_buf());
        (manager, temp_dir)
    }

    /// Helper to create a JSON file in a directory
    fn create_json_file(dir: &Path, name: &str, content: &str) -> PathBuf {
        let path = dir.join(name);
        let mut file = fs::File::create(&path).expect("Failed to create file");
        file.write_all(content.as_bytes()).expect("Failed to write file");
        path
    }

    // ===== get_default_claude_directory tests =====

    #[test]
    fn test_get_default_claude_directory_returns_home_if_exists() {
        // This test depends on the actual home directory
        let result = get_default_claude_directory();
        // Should always return something (either existing dir or home default)
        assert!(result.is_some());
        assert!(result.unwrap().ends_with(".claude"));
    }

    // ===== load_app_config tests =====

    #[test]
    fn test_load_app_config_returns_default_if_no_file() {
        let temp_dir = TempDir::new().expect("Failed to create temp dir");
        let config_path = temp_dir.path().join("nonexistent.json");

        let config = load_app_config(&config_path).expect("Should succeed");

        assert!(config.claude_directory.is_some());
    }

    #[test]
    fn test_load_app_config_parses_existing_config() {
        let temp_dir = TempDir::new().expect("Failed to create temp dir");
        let config_path = temp_dir.path().join("config.json");

        fs::write(&config_path, r#"{"claude_directory": "/custom/path"}"#)
            .expect("Failed to write config");

        let config = load_app_config(&config_path).expect("Should succeed");

        assert_eq!(config.claude_directory, Some("/custom/path".to_string()));
    }

    #[test]
    fn test_load_app_config_handles_invalid_json() {
        let temp_dir = TempDir::new().expect("Failed to create temp dir");
        let config_path = temp_dir.path().join("config.json");

        fs::write(&config_path, "not valid json").expect("Failed to write config");

        let config = load_app_config(&config_path).expect("Should return default");

        // Should return default config
        assert!(config.claude_directory.is_some());
    }

    // ===== save_app_config tests =====

    #[test]
    fn test_save_app_config_creates_directory() {
        let temp_dir = TempDir::new().expect("Failed to create temp dir");
        let config_path = temp_dir.path().join("subdir").join("config.json");

        let config = AppConfig {
            claude_directory: Some("/test/path".to_string()),
        };

        save_app_config(&config_path, &config).expect("Should succeed");

        assert!(config_path.exists());
    }

    #[test]
    fn test_save_app_config_writes_valid_json() {
        let temp_dir = TempDir::new().expect("Failed to create temp dir");
        let config_path = temp_dir.path().join("config.json");

        let config = AppConfig {
            claude_directory: Some("/test/path".to_string()),
        };

        save_app_config(&config_path, &config).expect("Should succeed");

        let content = fs::read_to_string(&config_path).expect("Should read file");
        let parsed: AppConfig = serde_json::from_str(&content).expect("Should parse JSON");

        assert_eq!(parsed.claude_directory, Some("/test/path".to_string()));
    }

    // ===== ConfigManager::load_configs tests =====

    #[test]
    fn test_load_configs_returns_empty_for_empty_dir() {
        let (manager, _temp_dir) = create_test_manager();

        let configs = manager.load_configs().expect("Should succeed");

        assert!(configs.is_empty());
    }

    #[test]
    fn test_load_configs_loads_json_files() {
        let (manager, temp_dir) = create_test_manager();

        create_json_file(
            temp_dir.path(),
            "test.json",
            r#"{"key": "value"}"#,
        );

        let configs = manager.load_configs().expect("Should succeed");

        assert_eq!(configs.len(), 1);
        assert_eq!(configs[0].name, "test.json");
        assert_eq!(configs[0].content["key"], "value");
    }

    #[test]
    fn test_load_configs_loads_settings_files() {
        let (manager, temp_dir) = create_test_manager();

        create_json_file(
            temp_dir.path(),
            "settings.local",
            r#"{"setting": "value"}"#,
        );

        let configs = manager.load_configs().expect("Should succeed");

        assert_eq!(configs.len(), 1);
        assert_eq!(configs[0].name, "settings.local");
    }

    #[test]
    fn test_load_configs_skips_invalid_json() {
        let (manager, temp_dir) = create_test_manager();

        create_json_file(temp_dir.path(), "valid.json", r#"{"key": "value"}"#);
        create_json_file(temp_dir.path(), "invalid.json", "not json");

        let configs = manager.load_configs().expect("Should succeed");

        assert_eq!(configs.len(), 1);
        assert_eq!(configs[0].name, "valid.json");
    }

    #[test]
    fn test_load_configs_error_if_dir_doesnt_exist() {
        let manager = ConfigManager::new(PathBuf::from("/nonexistent/path/12345"));

        let result = manager.load_configs();

        assert!(result.is_err());
        assert!(result.unwrap_err().contains("does not exist"));
    }

    // ===== ConfigManager::save_config tests =====

    #[test]
    fn test_save_config_writes_formatted_json() {
        let (manager, temp_dir) = create_test_manager();
        let file_path = temp_dir.path().join("save_test.json");
        let file_path_str = file_path.to_string_lossy().to_string();

        // Create the file first
        fs::write(&file_path, "{}").expect("Failed to create file");

        let content = serde_json::json!({"key": "value"});
        manager.save_config(&file_path_str, &content).expect("Should succeed");

        let saved = fs::read_to_string(&file_path).expect("Should read file");
        assert!(saved.contains("  \"key\": \"value\"")); // Pretty printed
    }

    #[test]
    fn test_save_config_rejects_path_outside_directory() {
        let (manager, _temp_dir) = create_test_manager();

        // Try to save outside the managed directory
        let outside_path = std::env::temp_dir().join("outside_test.json");
        let outside_path_str = outside_path.to_string_lossy().to_string();

        // Create the file outside
        fs::write(&outside_path, "{}").expect("Failed to create file");

        let content = serde_json::json!({"key": "value"});
        let result = manager.save_config(&outside_path_str, &content);

        assert!(result.is_err());
        assert!(result.unwrap_err().contains("outside of claude directory"));

        // Cleanup
        let _ = fs::remove_file(&outside_path);
    }

    // ===== ConfigManager::create_config tests =====

    #[test]
    fn test_create_config_adds_json_extension() {
        let (manager, _temp_dir) = create_test_manager();

        let config = manager
            .create_config("newconfig", serde_json::json!({"key": "value"}))
            .expect("Should succeed");

        assert_eq!(config.name, "newconfig.json");
        assert!(config.path.ends_with("newconfig.json"));
    }

    #[test]
    fn test_create_config_keeps_existing_extension() {
        let (manager, _temp_dir) = create_test_manager();

        let config = manager
            .create_config("custom.settings.json", serde_json::json!({}))
            .expect("Should succeed");

        assert_eq!(config.name, "custom.settings.json");
    }

    #[test]
    fn test_create_config_error_if_file_exists() {
        let (manager, temp_dir) = create_test_manager();

        // Create the file first
        create_json_file(temp_dir.path(), "existing.json", "{}");

        let result = manager.create_config("existing", serde_json::json!({}));

        assert!(result.is_err());
        assert!(result.unwrap_err().contains("already exists"));
    }

    #[test]
    fn test_create_config_creates_parent_dirs() {
        let temp_dir = TempDir::new().expect("Failed to create temp dir");
        let nested_path = temp_dir.path().join("nested").join("deep");
        let manager = ConfigManager::new(nested_path);

        let result = manager.create_config("test", serde_json::json!({}));

        assert!(result.is_ok());
    }

    // ===== ConfigManager::delete_config tests =====

    #[test]
    fn test_delete_config_removes_file() {
        let (manager, temp_dir) = create_test_manager();

        let file_path = create_json_file(temp_dir.path(), "to_delete.json", "{}");
        let file_path_str = file_path.to_string_lossy().to_string();

        manager.delete_config(&file_path_str).expect("Should succeed");

        assert!(!file_path.exists());
    }

    #[test]
    fn test_delete_config_rejects_path_outside_directory() {
        let (manager, _temp_dir) = create_test_manager();

        // Create a file outside the managed directory
        let outside_path = std::env::temp_dir().join("outside_delete_test.json");
        fs::write(&outside_path, "{}").expect("Failed to create file");
        let outside_path_str = outside_path.to_string_lossy().to_string();

        let result = manager.delete_config(&outside_path_str);

        assert!(result.is_err());
        assert!(result.unwrap_err().contains("outside of claude directory"));

        // File should still exist
        assert!(outside_path.exists());

        // Cleanup
        let _ = fs::remove_file(&outside_path);
    }

    // ===== ConfigManager::load_config_by_path tests =====

    #[test]
    fn test_load_config_by_path_returns_config() {
        let (manager, temp_dir) = create_test_manager();

        let file_path = create_json_file(
            temp_dir.path(),
            "load_test.json",
            r#"{"key": "value"}"#,
        );
        let file_path_str = file_path.to_string_lossy().to_string();

        let config = manager.load_config_by_path(&file_path_str).expect("Should succeed");

        assert_eq!(config.name, "load_test.json");
        assert_eq!(config.content["key"], "value");
    }

    #[test]
    fn test_load_config_by_path_error_if_not_exists() {
        let (manager, _temp_dir) = create_test_manager();

        let result = manager.load_config_by_path("/nonexistent/file.json");

        assert!(result.is_err());
        assert!(result.unwrap_err().contains("does not exist"));
    }
}