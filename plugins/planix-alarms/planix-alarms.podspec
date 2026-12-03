require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name = "planix-alarms"
  s.version = package["version"]
  s.summary = package["description"]
  s.license = package["license"] || "MIT"
  s.homepage = package["homepage"] || "https://planix.app"
  s.author = package["author"] || "Planix"
  s.source = { :git => "https://github.com/planix/planix-alarms.git", :tag => "v#{s.version}" }
  s.source_files = "ios/**/*.{swift,h,m,mm}"
  s.dependency "Capacitor"
  s.swift_version = "5.1"
  s.ios.deployment_target = "14.0"
end
