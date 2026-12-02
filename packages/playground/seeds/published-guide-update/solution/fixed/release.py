import shutil

def publish(root, stage, output):
    if output.exists():
        shutil.rmtree(output)
    shutil.copytree(stage, output)
