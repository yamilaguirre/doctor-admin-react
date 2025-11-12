<?php
// cron job for production only
$currentDir = __DIR__;
$skipDir = 'build';
$skipFile = 'cron.php';

// check if directory exists, so that everything else on the same level will be deleted
if (is_dir("$currentDir/$skipDir")) {

    // Remove loop
    $elements = glob("$currentDir/*");
    foreach ($elements as $element) {

        //Remove files except cron.php
        if (is_file($element) && $element != "$currentDir/$skipFile") {
            unlink($element);
        }

        //Remove directories except the build directory
        if (is_dir($element) && $element != "$currentDir/$skipDir") {
            deleteDirectory($element);
        }
    }

    //Move skipDir's files and directories to currentDir
    $elements = glob("$currentDir/$skipDir/{,.}[!.,!..]*", GLOB_MARK|GLOB_BRACE);
    foreach ($elements as $element) {
        $newPath = str_replace("$currentDir/$skipDir/", "$currentDir/", $element);
        rename($element, $newPath);
    }

    rmdir("$currentDir/$skipDir");
}

/**
 * Deletes a directory and all its contents recursively.
 *
 * @param string $dir The directory path to be deleted.
 * @return bool Returns true on success, false on failure.
 */
function deleteDirectory($dir) {
    if (!is_dir($dir)) {
        return false;
    }

    $files = glob("$dir/{,.}[!.,!..]*", GLOB_MARK|GLOB_BRACE);
    foreach ($files as $file){
        is_dir($file) ? deleteDirectory($file) : unlink($file);
    }

    return rmdir($dir);
}
