import shutil

def publish(root, stage, output):
    source = root / "public/stable"
    if not source.exists():
        source = stage
    shutil.copytree(source, output, dirs_exist_ok=True)
