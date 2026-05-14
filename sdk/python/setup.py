"""Agent Cost Radar — Python SDK setup."""

from setuptools import find_packages, setup

with open("README.md", encoding="utf-8") as f:
    long_description = f.read()

setup(
    name="agent-cost-radar",
    version="0.1.0",
    description="Track LLM usage and cost across agents, projects, and providers.",
    long_description=long_description,
    long_description_content_type="text/markdown",
    author="AI MAYAK",
    url="https://github.com/hhcreativelab-lang/agent-cost-radar",
    license="MIT",
    packages=find_packages(exclude=["tests", "tests.*"]),
    python_requires=">=3.9",
    install_requires=[
        # Zero runtime deps — uses stdlib urllib for HTTP.
    ],
    extras_require={
        "anthropic": ["anthropic>=0.30.0"],
        "openai": ["openai>=1.0.0"],
        "dev": ["pytest>=7.0", "pytest-cov>=4.0"],
    },
    classifiers=[
        "Development Status :: 3 - Alpha",
        "Intended Audience :: Developers",
        "License :: OSI Approved :: MIT License",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3 :: Only",
        "Programming Language :: Python :: 3.9",
        "Programming Language :: Python :: 3.10",
        "Programming Language :: Python :: 3.11",
        "Programming Language :: Python :: 3.12",
        "Topic :: Software Development :: Libraries :: Python Modules",
        "Topic :: System :: Monitoring",
    ],
    keywords=[
        "llm",
        "cost",
        "tracking",
        "observability",
        "anthropic",
        "openai",
        "claude",
        "gpt",
    ],
    project_urls={
        "Documentation": "https://github.com/hhcreativelab-lang/agent-cost-radar",
        "Source": "https://github.com/hhcreativelab-lang/agent-cost-radar",
        "Tracker": "https://github.com/hhcreativelab-lang/agent-cost-radar/issues",
    },
)
