
terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }

    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Etat distant optionnel
  # backend "s3" {
  #   bucket       = "REMPLACER-PAR-VOTRE-BUCKET-TFSTATE"
  #   key          = "gestion-dossiers/terraform.tfstate"
  #   region       = "eu-north-1"
  #   encrypt      = true
  # }
}

provider "aws" {
  region  = var.region
  profile = "terraform-login"

  default_tags {
    tags = {
      Project   = var.project
      ManagedBy = "terraform"
    }
  }
}

data "aws_availability_zones" "available" {
  state = "available"
}
