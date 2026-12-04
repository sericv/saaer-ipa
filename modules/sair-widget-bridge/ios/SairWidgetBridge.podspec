Pod::Spec.new do |s|
  s.name           = 'SairWidgetBridge'
  s.version        = '1.0.0'
  s.summary        = 'App Group & WidgetKit bridge for SAIR iOS'
  s.description    = 'Shares task and note snapshots with SAIR WidgetKit extension via App Groups and triggers timeline reloads.'
  s.author         = 'SAIR'
  s.homepage       = 'https://saeer.xyz'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
  s.frameworks = 'WidgetKit'
end
